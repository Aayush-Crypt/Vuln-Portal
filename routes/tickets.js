const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');

// VULN: Blind XSS — ticket body is stored and rendered unescaped in admin panel
router.get('/', requireAuth, (req, res) => {
  const user = req.session.user;
  let tickets;
  if (user.role === 'admin' || user.role === 'hr') {
    tickets = db.prepare('SELECT * FROM tickets ORDER BY id DESC').all();
  } else {
    tickets = db.prepare('SELECT * FROM tickets WHERE submitter_id = ? ORDER BY id DESC').all(user.id);
  }
  res.render('tickets', { user, tickets });
});

router.get('/new', requireAuth, (req, res) => {
  res.render('ticket-new', { user: req.session.user, success: null, error: null });
});

// VULN: Input stored raw, rendered unescaped in admin view = Blind XSS
router.post('/new', requireAuth, (req, res) => {
  const { subject, body, priority } = req.body;
  const user = req.session.user;
  db.prepare('INSERT INTO tickets (subject, body, priority, submitter_id, submitter_name) VALUES (?,?,?,?,?)').run(
    subject, body, priority || 'normal', user.id, user.name
  );
  res.render('ticket-new', { user, success: 'Ticket submitted successfully. An admin will review shortly.', error: null });
});

router.get('/view/:id', requireAuth, (req, res) => {
  const ticket = db.prepare('SELECT * FROM tickets WHERE id = ?').get(req.params.id);
  if (!ticket) return res.status(404).render('error', { user: req.session.user, message: 'Ticket not found' });
  res.render('ticket-view', { user: req.session.user, ticket });
});

// VULN: XSS polyglot execution — search param reflected without sanitization
router.get('/search', requireAuth, (req, res) => {
  const q = req.query.q || '';
  // VULN: q is embedded raw into response
  const results = db.prepare("SELECT * FROM tickets WHERE subject LIKE ? OR body LIKE ?").all(`%${q}%`, `%${q}%`);
  res.render('ticket-search', { user: req.session.user, q, results });
});

module.exports = router;

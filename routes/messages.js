const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireAuth } = require('../middleware/auth');

router.get('/', requireAuth, (req, res) => {
  const user = req.session.user;
  const inbox = db.prepare('SELECT * FROM messages WHERE to_id = ? ORDER BY id DESC').all(user.id);
  const sent = db.prepare('SELECT * FROM messages WHERE from_id = ? ORDER BY id DESC').all(user.id);
  db.prepare('UPDATE messages SET read = 1 WHERE to_id = ?').run(user.id);
  res.render('messages', { user, inbox, sent });
});

router.get('/compose', requireAuth, (req, res) => {
  const employees = db.prepare("SELECT id, name, username FROM users WHERE id != ? AND role != 'guest'").all(req.session.user.id);
  res.render('compose', { user: req.session.user, employees, success: null });
});

// VULN: Message body stored and rendered unescaped - stored XSS vector
router.post('/compose', requireAuth, (req, res) => {
  const { to_id, subject, body } = req.body;
  const user = req.session.user;
  const recipient = db.prepare('SELECT * FROM users WHERE id = ?').get(to_id);
  if (!recipient) return res.status(400).send('Recipient not found');
  db.prepare('INSERT INTO messages (from_id,to_id,from_name,to_name,subject,body) VALUES (?,?,?,?,?,?)').run(
    user.id, recipient.id, user.name, recipient.name, subject, body
  );
  const employees = db.prepare("SELECT id, name, username FROM users WHERE id != ? AND role != 'guest'").all(user.id);
  res.render('compose', { user, employees, success: 'Message sent successfully' });
});

router.get('/view/:id', requireAuth, (req, res) => {
  const msg = db.prepare('SELECT * FROM messages WHERE id = ?').get(req.params.id);
  if (!msg) return res.status(404).render('error', { user: req.session.user, message: 'Message not found' });
  res.render('message-view', { user: req.session.user, msg });
});

module.exports = router;

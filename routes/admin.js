const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');

// VULN: Role check uses cookie (forgeable) not session
router.get('/', requireAuth, requireRole('admin'), (req, res) => {
  const users = db.prepare('SELECT * FROM users').all();
  // VULN: Tickets rendered with raw body (blind XSS fires here when admin views)
  const tickets = db.prepare('SELECT * FROM tickets ORDER BY id DESC').all();
  const files = db.prepare('SELECT * FROM files ORDER BY id DESC').all();
  res.render('admin', { user: req.session.user, users, tickets, files });
});

router.get('/users', requireAuth, requireRole('admin'), (req, res) => {
  const users = db.prepare('SELECT * FROM users').all();
  res.render('admin-users', { user: req.session.user, users });
});

router.post('/users/toggle/:id', requireAuth, requireRole('admin'), (req, res) => {
  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (u) db.prepare('UPDATE users SET active = ? WHERE id = ?').run(u.active ? 0 : 1, u.id);
  res.redirect('/admin/users');
});

router.post('/users/delete/:id', requireAuth, requireRole('admin'), (req, res) => {
  db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
  res.redirect('/admin/users');
});

router.get('/settings', requireAuth, requireRole('admin'), (req, res) => {
  res.render('admin-settings', { user: req.session.user, saved: false });
});

router.post('/settings', requireAuth, requireRole('admin'), (req, res) => {
  res.render('admin-settings', { user: req.session.user, saved: true });
});

module.exports = router;

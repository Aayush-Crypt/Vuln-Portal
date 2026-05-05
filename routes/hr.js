const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');

router.get('/dashboard', requireAuth, (req, res) => {
  const user = req.session.user;
  const stats = {
    employees: db.prepare("SELECT COUNT(*) as c FROM users WHERE role != 'guest'").get().c,
    openTickets: db.prepare("SELECT COUNT(*) as c FROM tickets WHERE status = 'open'").get().c,
    messages: db.prepare('SELECT COUNT(*) as c FROM messages WHERE to_id = ? AND read = 0').get(user.id).c,
    reports: db.prepare('SELECT COUNT(*) as c FROM reports').get().c,
  };
  const recentTickets = db.prepare("SELECT * FROM tickets ORDER BY id DESC LIMIT 5").all();
  const recentMessages = db.prepare("SELECT * FROM messages WHERE to_id = ? ORDER BY id DESC LIMIT 5").all(user.id);
  res.render('dashboard', { user, stats, recentTickets, recentMessages });
});

// VULN: IDOR — any logged-in user can view any employee record by changing the ID
router.get('/employee/:id', requireAuth, (req, res) => {
  const emp = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!emp) return res.status(404).render('error', { user: req.session.user, message: 'Employee not found' });
  res.render('employee', { user: req.session.user, emp });
});

router.get('/employees', requireAuth, (req, res) => {
  const employees = db.prepare("SELECT id, name, username, department, email, role, hire_date FROM users WHERE role != 'guest'").all();
  res.render('employees', { user: req.session.user, employees });
});

router.get('/profile', requireAuth, (req, res) => {
  const emp = db.prepare('SELECT * FROM users WHERE id = ?').get(req.session.user.id);
  res.render('employee', { user: req.session.user, emp });
});

module.exports = router;

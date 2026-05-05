const express = require('express');
const router = express.Router();
const db = require('../db');

// VULN: No rate limiting, no auth on many endpoints

// VULN: IDOR — /api/employees/:id exposes all fields including salary/address
router.get('/employees', (req, res) => {
  const employees = db.prepare('SELECT * FROM users').all();
  res.json(employees);
});

router.get('/employees/:id', (req, res) => {
  const emp = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!emp) return res.status(404).json({ error: 'Not found' });
  res.json(emp);
});

// VULN: Password update with no auth check — any user can update any password
router.post('/employees/:id/password', (req, res) => {
  const { password } = req.body;
  db.prepare('UPDATE users SET password = ? WHERE id = ?').run(password, req.params.id);
  res.json({ success: true, message: 'Password updated' });
});

// VULN: Unrestricted endpoint dumps all tickets
router.get('/tickets', (req, res) => {
  const tickets = db.prepare('SELECT * FROM tickets').all();
  res.json(tickets);
});

router.get('/tickets/:id', (req, res) => {
  const t = db.prepare('SELECT * FROM tickets WHERE id = ?').get(req.params.id);
  res.json(t || { error: 'Not found' });
});

// VULN: Token-based auth — tokens stored in DB, easily guessable/brute-forced
router.get('/tokens', (req, res) => {
  const authHeader = req.headers.authorization;
  if (authHeader === 'Bearer sk-admin-tok-8f3a2b1c4d5e6f7a') {
    const tokens = db.prepare('SELECT * FROM api_tokens').all();
    return res.json(tokens);
  }
  res.status(401).json({ error: 'Unauthorized' });
});

// VULN: No auth required — anyone can access reports via API
router.get('/reports', (req, res) => {
  const reports = db.prepare('SELECT * FROM reports').all();
  res.json(reports);
});

// VULN: Unrestricted file listing
router.get('/files', (req, res) => {
  const files = db.prepare('SELECT * FROM files').all();
  res.json(files);
});

// VULN: User enumeration — no rate limit, predictable error messages
router.post('/auth/check', (req, res) => {
  const { username } = req.body;
  const user = db.prepare('SELECT id, username FROM users WHERE username = ?').get(username);
  res.json({ exists: !!user, message: user ? 'User found' : 'User not found' });
});

// VULN: API token generation without verification
router.post('/auth/token', (req, res) => {
  const { username, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE username = ? AND password = ?').get(username, password);
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });
  const token = 'sk-' + user.role + '-tok-' + Math.random().toString(36).slice(2);
  db.prepare('INSERT INTO api_tokens (user_id,token) VALUES (?,?)').run(user.id, token);
  res.json({ token, user_id: user.id, role: user.role });
});

// VULN: Mass assignment — user can update any field including role
router.put('/employees/:id', (req, res) => {
  const { name, email, department, role, salary } = req.body;
  db.prepare('UPDATE users SET name=?,email=?,department=?,role=?,salary=? WHERE id=?').run(
    name, email, department, role, salary, req.params.id
  );
  res.json({ success: true });
});

module.exports = router;

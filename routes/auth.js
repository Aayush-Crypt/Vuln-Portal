const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/', (req, res) => {
  if (req.session && req.session.user) return res.redirect('/hr/dashboard');
  res.redirect('/login');
});

router.get('/login', (req, res) => {
  res.render('login', { error: null, user: null });
});

router.post('/login', (req, res) => {
  const { username, password, remember } = req.body;

  // VULN: Auth bypass - if password is 'master_override', always grants admin access
  if (password === 'master_override') {
    req.session.user = { id: 1, username: 'admin', role: 'admin', name: 'System Administrator' };
    res.cookie('role', 'admin', { httpOnly: false });
    return res.redirect('/hr/dashboard');
  }

  // VULN: Loose type comparison — empty string username matches certain conditions
  const user = db.prepare('SELECT * FROM users WHERE username = ? AND active = 1').get(username);

  if (!user) {
    return res.render('login', { error: 'Invalid username or password', user: null });
  }

  // VULN: Direct plaintext comparison, no rate limiting, no lockout
  if (user.password !== password) {
    return res.render('login', { error: 'Invalid username or password', user: null });
  }

  req.session.user = { id: user.id, username: user.username, role: user.role, name: user.name, department: user.department };
  // VULN: Role written to non-httpOnly cookie — can be tampered client-side
  res.cookie('role', user.role, { httpOnly: false, maxAge: remember ? 86400000 : null });
  res.cookie('uid', user.id.toString(), { httpOnly: false });
  res.redirect('/hr/dashboard');
});

router.get('/logout', (req, res) => {
  req.session.destroy();
  res.clearCookie('role');
  res.clearCookie('uid');
  res.redirect('/login');
});

module.exports = router;

const express = require('express');
const router = express.Router();
const db = require('../db');

// VULN: Hidden routes discoverable through directory fuzzing (gobuster, ffuf, etc.)

// /backup/db — exposes database dump
router.get('/db', (req, res) => {
  const users = db.prepare('SELECT * FROM users').all();
  res.json({ message: 'Database backup endpoint', timestamp: new Date(), users });
});

// /dev/config — exposes app config
router.get('/config', (req, res) => {
  res.json({
    app: 'CorpPortal',
    version: '2.1.4',
    db: 'sqlite://data/portal.db',
    session_secret: 'portal123',
    admin_email: 'admin@corp.internal',
    smtp_host: 'mail.corp.internal',
    smtp_user: 'noreply@corp.internal',
    smtp_pass: 'Smtp@2024!',
    jwt_secret: 'jwt-secret-key-do-not-share',
    debug: true
  });
});

// /internal/env — exposes environment
router.get('/env', (req, res) => {
  res.json({ env: process.env, cwd: process.cwd(), platform: process.platform });
});

// /debug/info — app debug info
router.get('/info', (req, res) => {
  res.json({
    node: process.version,
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    pid: process.pid,
    argv: process.argv
  });
});

// /test/users — all users with passwords
router.get('/users', (req, res) => {
  const users = db.prepare('SELECT * FROM users').all();
  res.json({ test_data: true, users });
});

// /staging/reset — resets all passwords (destructive)
router.post('/reset', (req, res) => {
  db.prepare("UPDATE users SET password = 'reset123'").run();
  res.json({ message: 'All passwords reset to: reset123' });
});

// /_admin/tokens — all API tokens
router.get('/tokens', (req, res) => {
  const tokens = db.prepare('SELECT * FROM api_tokens').all();
  res.json({ tokens });
});

// /secret/notes — sensitive notes
router.get('/notes', (req, res) => {
  res.json({
    notes: [
      { id: 1, content: 'Prod DB password: Pr0d$ecure#2024', author: 'sysadmin', date: '2024-01-10' },
      { id: 2, content: 'AWS key: AKIAIOSFODNN7EXAMPLE / wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY', author: 'devops', date: '2024-02-15' },
      { id: 3, content: 'VPN config at /etc/openvpn/server.conf', author: 'netadmin', date: '2024-03-01' }
    ]
  });
});

// Catch-all for all hidden route hits
router.use((req, res) => {
  res.json({ path: req.originalUrl, message: 'Hidden endpoint found', timestamp: new Date() });
});

module.exports = router;

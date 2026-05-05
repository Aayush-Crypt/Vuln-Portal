const express = require('express');
const router = express.Router();
const { exec } = require('child_process');
const { requireAuth, requireRole } = require('../middleware/auth');

router.get('/', requireAuth, (req, res) => {
  res.render('diagnostics', { user: req.session.user, output: null, error: null });
});

// VULN: Command injection — host parameter passed directly to exec()
router.post('/ping', requireAuth, (req, res) => {
  const { host } = req.body;
  if (!host) return res.render('diagnostics', { user: req.session.user, output: null, error: 'Host required' });

  // VULN: No sanitization — allows: 127.0.0.1; cat /etc/passwd
  const cmd = `ping -c 3 ${host}`;
  exec(cmd, { timeout: 10000 }, (err, stdout, stderr) => {
    res.render('diagnostics', {
      user: req.session.user,
      output: stdout || stderr || (err && err.message),
      error: null,
      lastHost: host,
      lastCmd: 'ping'
    });
  });
});

// VULN: Command injection in traceroute
router.post('/traceroute', requireAuth, (req, res) => {
  const { host } = req.body;
  const cmd = `traceroute -m 5 ${host}`;
  exec(cmd, { timeout: 15000 }, (err, stdout, stderr) => {
    res.render('diagnostics', {
      user: req.session.user,
      output: stdout || stderr || (err && err.message),
      error: null,
      lastHost: host,
      lastCmd: 'traceroute'
    });
  });
});

// VULN: Command injection in nslookup
router.post('/nslookup', requireAuth, (req, res) => {
  const { host } = req.body;
  const cmd = `nslookup ${host}`;
  exec(cmd, { timeout: 5000 }, (err, stdout, stderr) => {
    res.render('diagnostics', {
      user: req.session.user,
      output: stdout || stderr || (err && err.message),
      error: null,
      lastHost: host,
      lastCmd: 'nslookup'
    });
  });
});

module.exports = router;

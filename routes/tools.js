const express = require('express');
const router = express.Router();
const fetch = require('node-fetch');
const { requireAuth } = require('../middleware/auth');

router.get('/', requireAuth, (req, res) => {
  res.render('tools', { user: req.session.user, preview: null, error: null, url: '' });
});

// VULN: SSRF — user-supplied URL fetched server-side without restriction
// Allows: http://169.254.169.254/latest/meta-data/ (AWS metadata)
//          http://127.0.0.1:22 (port scanning)
//          file:///etc/passwd  (local file — some fetch libs allow this)
//          http://internal-service/admin
router.post('/fetch', requireAuth, async (req, res) => {
  const { url } = req.body;
  if (!url) return res.render('tools', { user: req.session.user, preview: null, error: 'URL required', url: '' });

  try {
    // VULN: No URL validation, no allowlist, fetches any URL
    const response = await fetch(url, {
      timeout: 8000,
      headers: { 'User-Agent': 'CorpPortal-InternalFetcher/1.0' }
    });
    const contentType = response.headers.get('content-type') || '';
    let preview;
    if (contentType.includes('json')) {
      const json = await response.json();
      preview = JSON.stringify(json, null, 2);
    } else {
      preview = await response.text();
      // Trim large responses
      if (preview.length > 10000) preview = preview.slice(0, 10000) + '\n\n[... truncated ...]';
    }
    res.render('tools', { user: req.session.user, preview, error: null, url });
  } catch (err) {
    // VULN: Error message leaks internal info (connection refused, timeouts reveal port states)
    res.render('tools', { user: req.session.user, preview: null, error: `Fetch error: ${err.message}`, url });
  }
});

// VULN: Webhook sender — SSRF via webhook URL
router.post('/webhook', requireAuth, async (req, res) => {
  const { webhookUrl, payload } = req.body;
  try {
    await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload || '{"test":true}',
      timeout: 5000
    });
    res.json({ success: true, message: 'Webhook delivered' });
  } catch (err) {
    res.json({ success: false, error: err.message });
  }
});

module.exports = router;

const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireAuth } = require('../middleware/auth');

router.get('/', requireAuth, (req, res) => {
  const user = req.session.user;
  let reports;
  // VULN: Weak access control — cookie role manipulation lets regular users see admin reports
  const effectiveRole = req.cookies.role || user.role;
  if (effectiveRole === 'admin') {
    reports = db.prepare('SELECT * FROM reports ORDER BY id DESC').all();
  } else if (effectiveRole === 'hr') {
    reports = db.prepare("SELECT * FROM reports WHERE access_level IN ('all','hr') ORDER BY id DESC").all();
  } else {
    reports = db.prepare("SELECT * FROM reports WHERE access_level = 'all' ORDER BY id DESC").all();
  }
  res.render('reports', { user, reports });
});

router.get('/view/:id', requireAuth, (req, res) => {
  // VULN: No access level check on individual report — IDOR
  const report = db.prepare('SELECT * FROM reports WHERE id = ?').get(req.params.id);
  if (!report) return res.status(404).render('error', { user: req.session.user, message: 'Report not found' });
  res.render('report-view', { user: req.session.user, report });
});

router.get('/new', requireAuth, (req, res) => {
  res.render('report-new', { user: req.session.user, success: null });
});

router.post('/new', requireAuth, (req, res) => {
  const { title, content, access_level } = req.body;
  db.prepare('INSERT INTO reports (title,content,author,access_level) VALUES (?,?,?,?)').run(
    title, content, req.session.user.name, access_level || 'all'
  );
  res.render('report-new', { user: req.session.user, success: 'Report created successfully' });
});

module.exports = router;

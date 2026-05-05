const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');

// VULN: File upload — no proper MIME type validation, only checks extension (bypassable)
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '../public/uploads')),
  filename: (req, file, cb) => {
    // VULN: Preserves original filename structure, allows path-like names
    const safeName = Date.now() + '_' + file.originalname.replace(/\//g, '_');
    cb(null, safeName);
  }
});

// VULN: Only checks file extension, not actual content/MIME type
const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf', '.doc', '.docx', '.txt', '.png', '.jpg', '.jpeg', '.gif', '.zip', '.csv'];
    const ext = path.extname(file.originalname).toLowerCase();
    // VULN: Allows .html, .svg — can contain XSS; also bypassed with double extension: shell.php.jpg
    if (allowed.includes(ext) || ext === '') return cb(null, true);
    // VULN: No size limit properly enforced
    cb(null, true); // passes everything through anyway
  }
});

router.get('/', requireAuth, (req, res) => {
  const files = db.prepare('SELECT * FROM files ORDER BY id DESC').all();
  res.render('files', { user: req.session.user, files });
});

router.post('/upload', requireAuth, upload.single('file'), (req, res) => {
  if (!req.file) return res.redirect('/files');
  const user = req.session.user;
  db.prepare('INSERT INTO files (filename,original_name,uploader_id,uploader_name,mime_type,size) VALUES (?,?,?,?,?,?)').run(
    req.file.filename, req.file.originalname, user.id, user.name, req.file.mimetype, req.file.size
  );
  res.redirect('/files');
});

// VULN: Path traversal — user-controlled filename used to read files from disk
router.get('/download', requireAuth, (req, res) => {
  const filename = req.query.file;
  if (!filename) return res.status(400).send('Missing file parameter');
  // VULN: No path normalization — ../../etc/passwd works
  const filePath = path.join(__dirname, '../public/documents', filename);
  if (!fs.existsSync(filePath)) {
    return res.status(404).render('error', { user: req.session.user, message: `File not found: ${filename}` });
  }
  res.download(filePath);
});

// Document library listing (shows available docs)
router.get('/documents', requireAuth, (req, res) => {
  const docsDir = path.join(__dirname, '../public/documents');
  let docs = [];
  try { docs = fs.readdirSync(docsDir); } catch (e) {}
  res.render('documents', { user: req.session.user, docs });
});

module.exports = router;

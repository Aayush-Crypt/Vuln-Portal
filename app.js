/**
 * ⚠️  INTENTIONALLY VULNERABLE WEB APPLICATION ⚠️
 * FOR SECURITY TESTING PURPOSES ONLY
 * DO NOT DEPLOY TO PRODUCTION OR ANY PUBLIC-FACING ENVIRONMENT
 */

const express = require('express');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const path = require('path');
const fs = require('fs');

const app = express();
const HOST = '127.0.0.1';
const PORT = 7000;

// Ensure upload dirs exist
['public/uploads', 'public/documents', 'data'].forEach(d => {
  const full = path.join(__dirname, d);
  if (!fs.existsSync(full)) fs.mkdirSync(full, { recursive: true });
});

// View engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

// VULN: Weak session secret + no httpOnly on important cookies
app.use(session({
  secret: 'portal123',
  resave: false,
  saveUninitialized: true,
  cookie: { secure: false, httpOnly: false, maxAge: 86400000 }
}));

// Routes
app.use('/', require('./routes/auth'));
app.use('/hr', require('./routes/hr'));
app.use('/tickets', require('./routes/tickets'));
app.use('/files', require('./routes/files'));
app.use('/messages', require('./routes/messages'));
app.use('/admin', require('./routes/admin'));
app.use('/reports', require('./routes/reports'));
app.use('/api', require('./routes/api'));
app.use('/diagnostics', require('./routes/diagnostics'));
app.use('/tools', require('./routes/tools'));

// Hidden/fuzzable routes (VULN: directory enumerable)
app.use('/backup', require('./routes/hidden'));
app.use('/dev', require('./routes/hidden'));
app.use('/internal', require('./routes/hidden'));
app.use('/debug', require('./routes/hidden'));
app.use('/test', require('./routes/hidden'));
app.use('/staging', require('./routes/hidden'));
app.use('/_admin', require('./routes/hidden'));
app.use('/secret', require('./routes/hidden'));

app.listen(PORT, HOST, () => {
  console.log(`\n⚠️  VulnPortal running at http://${HOST}:${PORT}`);
  console.log('⚠️  FOR SECURITY TESTING ONLY - DO NOT EXPOSE PUBLICLY\n');
  console.log('Default accounts:');
  console.log('  admin / admin123');
  console.log('  john.doe / password1');
  console.log('  jane.smith / letmein');
  console.log('  hr.manager / hr2024');
  console.log('  guest / guest\n');
});

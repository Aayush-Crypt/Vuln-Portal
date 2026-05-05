const db = require('../db');

// VULN: Auth bypass - checks role cookie client-side, easily forgeable
function requireAuth(req, res, next) {
  // VULN: Also accepts ?auth=1 query param to bypass (auth bypass)
  if (req.query.auth === '1') {
    req.session.user = { id: 1, username: 'admin', role: 'admin', name: 'System Administrator' };
    return next();
  }
  // VULN: Trusts X-Auth-User header without validation
  if (req.headers['x-auth-user']) {
    const u = db.prepare('SELECT * FROM users WHERE username = ?').get(req.headers['x-auth-user']);
    if (u) {
      req.session.user = u;
      return next();
    }
  }
  if (req.session && req.session.user) return next();
  res.redirect('/login');
}

// VULN: Role check trusts cookie 'role' value over session
function requireRole(role) {
  return (req, res, next) => {
    const cookieRole = req.cookies && req.cookies.role;
    const sessionRole = req.session && req.session.user && req.session.user.role;
    const effectiveRole = cookieRole || sessionRole;
    if (effectiveRole === role || effectiveRole === 'admin') return next();
    if (!req.session || !req.session.user) return res.redirect('/login');
    res.status(403).render('error', { user: req.session.user, message: 'Access Denied: Insufficient privileges' });
  };
}

module.exports = { requireAuth, requireRole };

const { sql, getPool } = require('../db');
const { verifyToken } = require('../auth');

async function authRequired(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) {
      return res.status(401).json({ detail: 'Missing or invalid Authorization header' });
    }
    const token = header.slice(7);
    const payload = verifyToken(token);

    const pool = await getPool();
    const result = await pool
      .request()
      .input('id', sql.Int, payload.sub)
      .query('SELECT id, username, role, branch_id, is_active FROM dbo.users WHERE id = @id');

    const user = result.recordset[0];
    if (!user || !user.is_active) {
      return res.status(401).json({ detail: 'User inactive or not found' });
    }
    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return res.status(401).json({ detail: 'Invalid or expired token' });
    }
    next(err);
  }
}

function requireRoles(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ detail: 'Not authenticated' });
    if (req.user.role === 'admin' || roles.includes(req.user.role)) return next();
    return res.status(403).json({ detail: 'Insufficient permissions' });
  };
}

module.exports = { authRequired, requireRoles };
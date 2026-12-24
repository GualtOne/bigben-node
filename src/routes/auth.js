const express = require('express');
const { sql, getPool } = require('../db');
const { verifyPassword, createToken } = require('../auth');

const router = express.Router();

router.post('/login', async (req, res, next) => {
  try {
    const { username, password } = req.body || {};
    if (!username || !password) {
      return res.status(400).json({ detail: 'username and password required' });
    }

    const pool = await getPool();
    const result = await pool
      .request()
      .input('username', sql.NVarChar(100), username)
      .query('SELECT id, username, password_hash, role, is_active FROM dbo.users WHERE username = @username');

    const user = result.recordset[0];
    if (!user || !user.is_active || !verifyPassword(password, user.password_hash)) {
      return res.status(401).json({ detail: 'Invalid credentials' });
    }
    res.json({ access_token: createToken(user), token_type: 'bearer' });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
require('dotenv').config();
const { sql, getPool } = require('./src/db');

(async () => {
  try {
    const pool = await getPool();
    const r = await pool.request()
      .input('u', sql.NVarChar(100), 'admin')
      .query('SELECT id, username, role, is_active FROM dbo.users WHERE username = @u');
    console.log('OK, users:', r.recordset);
  } catch (e) {
    console.error('FAIL');
    console.error('name:', e.name);
    console.error('message:', e.message);
    console.error('code:', e.code);
    console.error('number:', e.number);
    console.error('sqlstate:', e.sqlstate);
    console.error('originalError:', e.originalError);
    console.error('full:', e);
  } finally {
    process.exit(0);
  }
})();
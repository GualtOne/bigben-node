const sql = require('mssql/msnodesqlv8');
require('dotenv').config();

const config = {
  server: process.env.DB_SERVER || 'localhost',
  database: process.env.DB_DATABASE || 'BigBenDB',
  driver: 'msnodesqlv8',
  options: {
    trustedConnection: true,
    encrypt: false,
    trustServerCertificate: true,
    enableArithAbort: true,
  },
  pool: { max: 10, min: 0, idleTimeoutMillis: 30000 },
};
poolPromise = new sql.ConnectionPool(config)
  .connect()
  .then((pool) => {
    console.log('[db] MSSQL connected');
    pool.on('error', (e) => {
      console.error('[db] pool error:', e && e.message, e && e.code, e);
    });
    return pool;
  })
  .catch((err) => {
    poolPromise = null;
    console.error('[db] connection error full:', err);
    console.error('[db] connection error message:', err && err.message);
    console.error('[db] connection error code:', err && err.code);
    console.error('[db] connection error original:', err && err.originalError);
    throw err;
  });

function getPool() {
  if (!poolPromise) {
    poolPromise = new sql.ConnectionPool(config)
      .connect()
      .then((pool) => {
        console.log('[db] MSSQL connected');
        return pool;
      })
      .catch((err) => {
        poolPromise = null;
        console.error('[db] connection error:', err.message);
        throw err;
      });
  }
  return poolPromise;
}

module.exports = { sql, getPool };
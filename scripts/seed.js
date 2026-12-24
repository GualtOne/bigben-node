require('dotenv').config();
const { sql, getPool } = require('../src/db');
const { hashPassword } = require('../src/auth');

(async () => {
  try {
    const pool = await getPool();

    const userCheck = await pool.request()
      .input('u', sql.NVarChar(100), 'admin')
      .query('SELECT id FROM dbo.users WHERE username = @u');

    if (!userCheck.recordset[0]) {
      await pool.request()
        .input('username', sql.NVarChar(100), 'admin')
        .input('password_hash', sql.NVarChar(255), hashPassword('admin123'))
        .input('role', sql.NVarChar(30), 'admin')
        .query(`INSERT INTO dbo.users (username, password_hash, role) VALUES (@username, @password_hash, @role)`);
      console.log('Создан пользователь admin / admin123');
    }

    const branchCheck = await pool.request().query('SELECT id FROM dbo.branches');
    if (!branchCheck.recordset[0]) {
      await pool.request()
        .input('name', sql.NVarChar(200), 'Центральный')
        .input('address', sql.NVarChar(500), 'г. Москва, ул. Тверская, 1')
        .input('phone', sql.NVarChar(50), '+7 495 123-45-67')
        .input('email', sql.NVarChar(100), 'central@bigben.ru')
        .query(`INSERT INTO dbo.branches (name, address, phone, email) VALUES (@name, @address, @phone, @email)`);
      console.log("Создан филиал 'Центральный'");
    }

    console.log('Готово');
    process.exit(0);
  } catch (e) {
    console.error(e);
    process.exit(1);
  }
})();
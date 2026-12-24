const express = require('express');
const { sql, getPool } = require('../db');
const { authRequired, requireRoles } = require('../middleware/auth');

const router = express.Router();
router.use(authRequired);

router.get('/', async (req, res, next) => {
  try {
    const { branch_id, student_id, date_from, date_to } = req.query;
    const request = (await getPool()).request();
    const where = [];
    if (branch_id) { where.push('branch_id = @branch_id'); request.input('branch_id', sql.Int, Number(branch_id)); }
    if (student_id) { where.push('student_id = @student_id'); request.input('student_id', sql.Int, Number(student_id)); }
    if (date_from) { where.push('payment_date >= @date_from'); request.input('date_from', sql.DateTime2, new Date(date_from)); }
    if (date_to) { where.push('payment_date <= @date_to'); request.input('date_to', sql.DateTime2, new Date(date_to)); }
    const result = await request.query(
      `SELECT * FROM dbo.payments ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY payment_date DESC`
    );
    res.json(result.recordset);
  } catch (e) { next(e); }
});

router.post('/', requireRoles('branch_manager', 'manager'), async (req, res, next) => {
  try {
    const { student_id, branch_id, amount, payment_type = 'tuition', description = null, payment_date = null } = req.body || {};
    if (student_id === undefined || branch_id === undefined || amount === undefined) {
      return res.status(400).json({ detail: 'student_id, branch_id, amount required' });
    }

    const pool = await getPool();
    const [s, b] = await Promise.all([
      pool.request().input('id', sql.Int, student_id).query('SELECT id FROM dbo.students WHERE id = @id'),
      pool.request().input('id', sql.Int, branch_id).query('SELECT id FROM dbo.branches WHERE id = @id'),
    ]);
    if (!s.recordset[0]) return res.status(400).json({ detail: 'Student not found' });
    if (!b.recordset[0]) return res.status(400).json({ detail: 'Branch not found' });

    const request = pool.request()
      .input('student_id', sql.Int, student_id)
      .input('branch_id', sql.Int, branch_id)
      .input('amount', sql.Decimal(12, 2), amount)
      .input('payment_type', sql.NVarChar(20), payment_type)
      .input('description', sql.NVarChar(500), description);

    let query;
    if (payment_date) {
      request.input('payment_date', sql.DateTime2, new Date(payment_date));
      query = `INSERT INTO dbo.payments (student_id, branch_id, amount, payment_type, description, payment_date)
               OUTPUT INSERTED.*
               VALUES (@student_id, @branch_id, @amount, @payment_type, @description, @payment_date)`;
    } else {
      query = `INSERT INTO dbo.payments (student_id, branch_id, amount, payment_type, description)
               OUTPUT INSERTED.*
               VALUES (@student_id, @branch_id, @amount, @payment_type, @description)`;
    }
    const result = await request.query(query);
    res.status(201).json(result.recordset[0]);
  } catch (e) { next(e); }
});

module.exports = router;
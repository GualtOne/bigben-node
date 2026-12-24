const express = require('express');
const { sql, getPool } = require('../db');
const { authRequired } = require('../middleware/auth');

const router = express.Router();
router.use(authRequired);

// Доход по филиалам за период
router.get('/income', async (req, res, next) => {
  try {
    const { date_from, date_to } = req.query;
    const request = (await getPool()).request();
    const where = [];
    if (date_from) { where.push('p.payment_date >= @date_from'); request.input('date_from', sql.DateTime2, new Date(date_from)); }
    if (date_to) { where.push('p.payment_date <= @date_to'); request.input('date_to', sql.DateTime2, new Date(date_to)); }

    const result = await request.query(`
      SELECT p.branch_id, b.name AS branch_name,
             SUM(p.amount) AS total, COUNT(p.id) AS count
      FROM dbo.payments p
      JOIN dbo.branches b ON b.id = p.branch_id
      ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
      GROUP BY p.branch_id, b.name
      ORDER BY p.branch_id
    `);
    res.json(result.recordset.map((r) => ({
      branch_id: r.branch_id,
      branch_name: r.branch_name,
      total: Number(r.total),
      count: r.count,
    })));
  } catch (e) { next(e); }
});

// Движение контингента по филиалам
router.get('/enrollment', async (req, res, next) => {
  try {
    const { date_from } = req.query;
    const pool = await getPool();

    const activeResult = await pool.request().query(`
      SELECT c.branch_id, COUNT(s.id) AS cnt
      FROM dbo.students s
      JOIN dbo.clients c ON c.id = s.client_id
      WHERE s.status = 'active'
      GROUP BY c.branch_id
    `);
    const activeMap = Object.fromEntries(activeResult.recordset.map((r) => [r.branch_id, r.cnt]));

    const newReq = pool.request();
    let newQuery = `
      SELECT c.branch_id, COUNT(s.id) AS cnt
      FROM dbo.students s
      JOIN dbo.clients c ON c.id = s.client_id
    `;
    if (date_from) {
      newReq.input('date_from', sql.Date, new Date(date_from));
      newQuery += ' WHERE s.enrollment_date >= @date_from';
    }
    newQuery += ' GROUP BY c.branch_id';
    const newResult = await newReq.query(newQuery);
    const newMap = Object.fromEntries(newResult.recordset.map((r) => [r.branch_id, r.cnt]));

    const branches = await pool.request().query('SELECT id, name FROM dbo.branches ORDER BY id');
    res.json(
      branches.recordset.map((b) => ({
        branch_id: b.id,
        branch_name: b.name,
        active_students: activeMap[b.id] || 0,
        new_students: newMap[b.id] || 0,
      }))
    );
  } catch (e) { next(e); }
});

module.exports = router;
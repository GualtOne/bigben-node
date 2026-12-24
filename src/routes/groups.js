const express = require('express');
const { sql, getPool } = require('../db');
const { authRequired, requireRoles } = require('../middleware/auth');

const router = express.Router();
router.use(authRequired);

router.get('/', async (req, res, next) => {
  try {
    const { branch_id, status } = req.query;
    const request = (await getPool()).request();
    const where = [];
    if (branch_id) { where.push('branch_id = @branch_id'); request.input('branch_id', sql.Int, Number(branch_id)); }
    if (status) { where.push('status = @status'); request.input('status', sql.NVarChar(20), status); }
    const result = await request.query(
      `SELECT * FROM dbo.course_groups ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY id`
    );
    res.json(result.recordset);
  } catch (e) { next(e); }
});

router.post('/', requireRoles('branch_manager'), async (req, res, next) => {
  try {
    const { name, branch_id, teacher_name = null, start_date = null, end_date = null, status = 'active' } = req.body || {};
    if (!name || !branch_id) return res.status(400).json({ detail: 'name and branch_id required' });

    const pool = await getPool();
    const check = await pool.request().input('id', sql.Int, branch_id)
      .query('SELECT id FROM dbo.branches WHERE id = @id');
    if (!check.recordset[0]) return res.status(400).json({ detail: 'Branch not found' });

    const result = await pool.request()
      .input('name', sql.NVarChar(200), name)
      .input('branch_id', sql.Int, branch_id)
      .input('teacher_name', sql.NVarChar(200), teacher_name)
      .input('start_date', sql.Date, start_date)
      .input('end_date', sql.Date, end_date)
      .input('status', sql.NVarChar(20), status)
      .query(`
        INSERT INTO dbo.course_groups (name, branch_id, teacher_name, start_date, end_date, status)
        OUTPUT INSERTED.*
        VALUES (@name, @branch_id, @teacher_name, @start_date, @end_date, @status)
      `);
    res.status(201).json(result.recordset[0]);
  } catch (e) { next(e); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const result = await (await getPool()).request()
      .input('id', sql.Int, Number(req.params.id))
      .query('SELECT * FROM dbo.course_groups WHERE id = @id');
    if (!result.recordset[0]) return res.status(404).json({ detail: 'Group not found' });
    res.json(result.recordset[0]);
  } catch (e) { next(e); }
});

router.patch('/:id', requireRoles('branch_manager'), async (req, res, next) => {
  try {
    const fields = { name: sql.NVarChar(200), teacher_name: sql.NVarChar(200),
                     start_date: sql.Date, end_date: sql.Date, status: sql.NVarChar(20) };
    const updates = [];
    const request = (await getPool()).request().input('id', sql.Int, Number(req.params.id));
    for (const [f, t] of Object.entries(fields)) {
      if (req.body[f] !== undefined) {
        updates.push(`${f} = @${f}`);
        request.input(f, t, req.body[f]);
      }
    }
    if (!updates.length) return res.status(400).json({ detail: 'No fields to update' });
    const result = await request.query(
      `UPDATE dbo.course_groups SET ${updates.join(', ')} OUTPUT INSERTED.* WHERE id = @id`
    );
    if (!result.recordset[0]) return res.status(404).json({ detail: 'Group not found' });
    res.json(result.recordset[0]);
  } catch (e) { next(e); }
});

module.exports = router;
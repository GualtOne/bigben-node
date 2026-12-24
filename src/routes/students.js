const express = require('express');
const { sql, getPool } = require('../db');
const { authRequired, requireRoles } = require('../middleware/auth');

const router = express.Router();
router.use(authRequired);

router.get('/', async (req, res, next) => {
  try {
    const { status } = req.query;
    const request = (await getPool()).request();
    let query = 'SELECT * FROM dbo.students';
    if (status) { query += ' WHERE status = @status'; request.input('status', sql.NVarChar(20), status); }
    query += ' ORDER BY id';
    const result = await request.query(query);
    res.json(result.recordset);
  } catch (e) { next(e); }
});

router.post('/', requireRoles('branch_manager', 'manager'), async (req, res, next) => {
  try {
    const { client_id, status = 'active', enrollment_date = null } = req.body || {};
    if (!client_id) return res.status(400).json({ detail: 'client_id required' });

    const pool = await getPool();
    const check = await pool.request().input('id', sql.Int, client_id)
      .query('SELECT id FROM dbo.clients WHERE id = @id');
    if (!check.recordset[0]) return res.status(400).json({ detail: 'Client not found' });

    const request = pool.request()
      .input('client_id', sql.Int, client_id)
      .input('status', sql.NVarChar(20), status);
    let query;
    if (enrollment_date) {
      request.input('enrollment_date', sql.Date, enrollment_date);
      query = `INSERT INTO dbo.students (client_id, status, enrollment_date)
               OUTPUT INSERTED.* VALUES (@client_id, @status, @enrollment_date)`;
    } else {
      query = `INSERT INTO dbo.students (client_id, status)
               OUTPUT INSERTED.* VALUES (@client_id, @status)`;
    }
    const result = await request.query(query);
    res.status(201).json(result.recordset[0]);
  } catch (e) { next(e); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const result = await (await getPool()).request()
      .input('id', sql.Int, Number(req.params.id))
      .query('SELECT * FROM dbo.students WHERE id = @id');
    if (!result.recordset[0]) return res.status(404).json({ detail: 'Student not found' });
    res.json(result.recordset[0]);
  } catch (e) { next(e); }
});

router.patch('/:id', requireRoles('branch_manager', 'manager'), async (req, res, next) => {
  try {
    const fields = { status: sql.NVarChar(20), enrollment_date: sql.Date };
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
      `UPDATE dbo.students SET ${updates.join(', ')} OUTPUT INSERTED.* WHERE id = @id`
    );
    if (!result.recordset[0]) return res.status(404).json({ detail: 'Student not found' });
    res.json(result.recordset[0]);
  } catch (e) { next(e); }
});

module.exports = router;
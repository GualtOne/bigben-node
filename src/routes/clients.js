const express = require('express');
const { sql, getPool } = require('../db');
const { authRequired, requireRoles } = require('../middleware/auth');

const router = express.Router();
router.use(authRequired);

router.get('/', async (req, res, next) => {
  try {
    const { branch_id, client_type } = req.query;
    const request = (await getPool()).request();
    const where = [];
    if (branch_id) { where.push('branch_id = @branch_id'); request.input('branch_id', sql.Int, Number(branch_id)); }
    if (client_type) { where.push('client_type = @client_type'); request.input('client_type', sql.NVarChar(20), client_type); }
    const result = await request.query(
      `SELECT * FROM dbo.clients ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY id`
    );
    res.json(result.recordset);
  } catch (e) { next(e); }
});

router.post('/', requireRoles('branch_manager', 'manager'), async (req, res, next) => {
  try {
    const { full_name, phone = null, email = null, birth_date = null, branch_id, client_type = 'student' } = req.body || {};
    if (!full_name || !branch_id) return res.status(400).json({ detail: 'full_name and branch_id required' });

    const pool = await getPool();
    const branchCheck = await pool.request().input('id', sql.Int, branch_id)
      .query('SELECT id FROM dbo.branches WHERE id = @id');
    if (!branchCheck.recordset[0]) return res.status(400).json({ detail: 'Branch not found' });

    const result = await pool
      .request()
      .input('full_name', sql.NVarChar(200), full_name)
      .input('phone', sql.NVarChar(50), phone)
      .input('email', sql.NVarChar(100), email)
      .input('birth_date', sql.Date, birth_date)
      .input('branch_id', sql.Int, branch_id)
      .input('client_type', sql.NVarChar(20), client_type)
      .query(`
        INSERT INTO dbo.clients (full_name, phone, email, birth_date, branch_id, client_type)
        OUTPUT INSERTED.*
        VALUES (@full_name, @phone, @email, @birth_date, @branch_id, @client_type)
      `);
    res.status(201).json(result.recordset[0]);
  } catch (e) { next(e); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const result = await (await getPool()).request()
      .input('id', sql.Int, Number(req.params.id))
      .query('SELECT * FROM dbo.clients WHERE id = @id');
    if (!result.recordset[0]) return res.status(404).json({ detail: 'Client not found' });
    res.json(result.recordset[0]);
  } catch (e) { next(e); }
});

router.patch('/:id', requireRoles('branch_manager', 'manager'), async (req, res, next) => {
  try {
    const fields = { full_name: sql.NVarChar(200), phone: sql.NVarChar(50), email: sql.NVarChar(100),
                     birth_date: sql.Date, branch_id: sql.Int, client_type: sql.NVarChar(20) };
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
      `UPDATE dbo.clients SET ${updates.join(', ')} OUTPUT INSERTED.* WHERE id = @id`
    );
    if (!result.recordset[0]) return res.status(404).json({ detail: 'Client not found' });
    res.json(result.recordset[0]);
  } catch (e) { next(e); }
});

module.exports = router;
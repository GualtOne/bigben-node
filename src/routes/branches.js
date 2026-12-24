const express = require('express');
const { sql, getPool } = require('../db');
const { authRequired, requireRoles } = require('../middleware/auth');

const router = express.Router();
router.use(authRequired);

router.get('/', async (req, res, next) => {
  try {
    const pool = await getPool();
    const result = await pool.request().query('SELECT * FROM dbo.branches ORDER BY id');
    res.json(result.recordset);
  } catch (e) { next(e); }
});

router.post('/', requireRoles('admin'), async (req, res, next) => {
  try {
    const { name, address = null, phone = null, email = null, status = 'active' } = req.body || {};
    if (!name) return res.status(400).json({ detail: 'name is required' });

    const pool = await getPool();
    const result = await pool
      .request()
      .input('name', sql.NVarChar(200), name)
      .input('address', sql.NVarChar(500), address)
      .input('phone', sql.NVarChar(50), phone)
      .input('email', sql.NVarChar(100), email)
      .input('status', sql.NVarChar(20), status)
      .query(`
        INSERT INTO dbo.branches (name, address, phone, email, status)
        OUTPUT INSERTED.*
        VALUES (@name, @address, @phone, @email, @status)
      `);
    res.status(201).json(result.recordset[0]);
  } catch (e) { next(e); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const pool = await getPool();
    const result = await pool
      .request()
      .input('id', sql.Int, Number(req.params.id))
      .query('SELECT * FROM dbo.branches WHERE id = @id');
    if (!result.recordset[0]) return res.status(404).json({ detail: 'Branch not found' });
    res.json(result.recordset[0]);
  } catch (e) { next(e); }
});

router.patch('/:id', requireRoles('admin'), async (req, res, next) => {
  try {
    const fields = ['name', 'address', 'phone', 'email', 'status'];
    const updates = [];
    const request = (await getPool()).request().input('id', sql.Int, Number(req.params.id));
    const types = {
      name: sql.NVarChar(200),
      address: sql.NVarChar(500),
      phone: sql.NVarChar(50),
      email: sql.NVarChar(100),
      status: sql.NVarChar(20),
    };
    for (const f of fields) {
      if (req.body[f] !== undefined) {
        updates.push(`${f} = @${f}`);
        request.input(f, types[f], req.body[f]);
      }
    }
    if (!updates.length) return res.status(400).json({ detail: 'No fields to update' });

    const result = await request.query(
      `UPDATE dbo.branches SET ${updates.join(', ')} OUTPUT INSERTED.* WHERE id = @id`
    );
    if (!result.recordset[0]) return res.status(404).json({ detail: 'Branch not found' });
    res.json(result.recordset[0]);
  } catch (e) { next(e); }
});

router.delete('/:id', requireRoles('admin'), async (req, res, next) => {
  try {
    const pool = await getPool();
    const result = await pool
      .request()
      .input('id', sql.Int, Number(req.params.id))
      .query(`UPDATE dbo.branches SET status = 'inactive' WHERE id = @id`);
    if (result.rowsAffected[0] === 0) return res.status(404).json({ detail: 'Branch not found' });
    res.status(204).send();
  } catch (e) { next(e); }
});

module.exports = router;
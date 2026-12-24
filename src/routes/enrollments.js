const express = require('express');
const { sql, getPool } = require('../db');
const { authRequired, requireRoles } = require('../middleware/auth');

const router = express.Router();
router.use(authRequired);

router.get('/', async (req, res, next) => {
  try {
    const { student_id, group_id } = req.query;
    const request = (await getPool()).request();
    const where = [];
    if (student_id) { where.push('student_id = @student_id'); request.input('student_id', sql.Int, Number(student_id)); }
    if (group_id) { where.push('group_id = @group_id'); request.input('group_id', sql.Int, Number(group_id)); }
    const result = await request.query(
      `SELECT * FROM dbo.enrollments ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY id`
    );
    res.json(result.recordset);
  } catch (e) { next(e); }
});

router.post('/', requireRoles('branch_manager', 'manager'), async (req, res, next) => {
  try {
    const { student_id, group_id, status = 'active' } = req.body || {};
    if (!student_id || !group_id) return res.status(400).json({ detail: 'student_id and group_id required' });

    const pool = await getPool();
    const [s, g] = await Promise.all([
      pool.request().input('id', sql.Int, student_id).query('SELECT id FROM dbo.students WHERE id = @id'),
      pool.request().input('id', sql.Int, group_id).query('SELECT id FROM dbo.course_groups WHERE id = @id'),
    ]);
    if (!s.recordset[0]) return res.status(400).json({ detail: 'Student not found' });
    if (!g.recordset[0]) return res.status(400).json({ detail: 'Group not found' });

    const result = await pool.request()
      .input('student_id', sql.Int, student_id)
      .input('group_id', sql.Int, group_id)
      .input('status', sql.NVarChar(20), status)
      .query(`
        INSERT INTO dbo.enrollments (student_id, group_id, status)
        OUTPUT INSERTED.* VALUES (@student_id, @group_id, @status)
      `);
    res.status(201).json(result.recordset[0]);
  } catch (e) { next(e); }
});

router.patch('/:id', requireRoles('branch_manager', 'manager'), async (req, res, next) => {
  try {
    const { status } = req.body || {};
    if (status === undefined) return res.status(400).json({ detail: 'status required' });
    const result = await (await getPool()).request()
      .input('id', sql.Int, Number(req.params.id))
      .input('status', sql.NVarChar(20), status)
      .query(`UPDATE dbo.enrollments SET status = @status OUTPUT INSERTED.* WHERE id = @id`);
    if (!result.recordset[0]) return res.status(404).json({ detail: 'Enrollment not found' });
    res.json(result.recordset[0]);
  } catch (e) { next(e); }
});

module.exports = router;
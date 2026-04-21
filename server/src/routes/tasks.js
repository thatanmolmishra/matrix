import { Router } from 'express';
import pool from '../db/pool.js';
import { authenticate } from '../middleware/auth.js';
const router = Router();
router.use(authenticate);

router.get('/', async (req, res) => {
  try {
    const { client_id, status } = req.query;
    let q = `SELECT t.*, c.name as client_name FROM tasks t LEFT JOIN clients c ON t.client_id = c.id`;
    const conds = [], params = [];
    if (client_id) { params.push(client_id); conds.push(`t.client_id = $${params.length}`); }
    if (status) { params.push(status); conds.push(`t.status = $${params.length}`); }
    if (conds.length) q += ' WHERE ' + conds.join(' AND ');
    q += ' ORDER BY t.priority DESC, t.deadline ASC NULLS LAST';
    const result = await pool.query(q, params);
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/', async (req, res) => {
  try {
    const { client_id, title, description, deadline, priority } = req.body;
    const result = await pool.query(
      `INSERT INTO tasks (client_id, title, description, deadline, priority) VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [client_id, title, description, deadline, priority || 0]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/:id', async (req, res) => {
  try {
    const { title, description, deadline, status, priority } = req.body;
    const completed = status === 'complete' ? 'NOW()' : 'NULL';
    const result = await pool.query(
      `UPDATE tasks SET title=$1, description=$2, deadline=$3, status=$4, priority=$5, completed_at=${completed} WHERE id=$6 RETURNING *`,
      [title, description, deadline, status, priority || 0, req.params.id]
    );
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM tasks WHERE id = $1', [req.params.id]);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

export default router;

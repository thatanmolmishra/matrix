import { Router } from 'express';
import pool from '../db/pool.js';
import { authenticate } from '../middleware/auth.js';
const router = Router();
router.use(authenticate);

router.get('/', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT c.*, 
        (SELECT COUNT(*) FROM posts WHERE client_id = c.id) as post_count,
        (SELECT followers FROM performance_snapshots WHERE client_id = c.id ORDER BY date_to DESC LIMIT 1) as current_followers,
        (SELECT COUNT(*) FROM tasks WHERE client_id = c.id AND status != 'complete') as pending_tasks
      FROM clients c ORDER BY c.created_at DESC
    `);
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM clients WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Client not found' });
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/', async (req, res) => {
  try {
    const { name, linkedin_url, start_date, initial_followers, expect_growth, expect_engagement, expect_reach, notes } = req.body;
    const result = await pool.query(
      `INSERT INTO clients (name, linkedin_url, start_date, initial_followers, expect_growth, expect_engagement, expect_reach, notes) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [name, linkedin_url, start_date, initial_followers || 0, expect_growth || false, expect_engagement || false, expect_reach || false, notes]
    );
    if (initial_followers) {
      await pool.query(`INSERT INTO performance_snapshots (client_id, date_from, date_to, followers) VALUES ($1, $2, $2, $3)`, [result.rows[0].id, start_date || new Date(), initial_followers]);
    }
    res.status(201).json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/:id', async (req, res) => {
  try {
    const { name, linkedin_url, start_date, initial_followers, expect_growth, expect_engagement, expect_reach, notes, status } = req.body;
    const result = await pool.query(
      `UPDATE clients SET name=$1, linkedin_url=$2, start_date=$3, initial_followers=$4, expect_growth=$5, expect_engagement=$6, expect_reach=$7, notes=$8, status=$9, updated_at=NOW() WHERE id=$10 RETURNING *`,
      [name, linkedin_url, start_date, initial_followers, expect_growth, expect_engagement, expect_reach, notes, status || 'active', req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Client not found' });
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM clients WHERE id = $1', [req.params.id]);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

export default router;

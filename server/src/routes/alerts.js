import { Router } from 'express';
import pool from '../db/pool.js';
import { authenticate } from '../middleware/auth.js';
const router = Router();
router.use(authenticate);

router.get('/', async (req, res) => {
  try {
    const result = await pool.query(`SELECT a.*, c.name as client_name FROM alerts a LEFT JOIN clients c ON a.client_id = c.id ORDER BY a.created_at DESC LIMIT 50`);
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/:id/read', async (req, res) => {
  try {
    await pool.query('UPDATE alerts SET is_read = true WHERE id = $1', [req.params.id]);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/check', async (req, res) => {
  try {
    const clients = await pool.query('SELECT * FROM clients WHERE status = $1', ['active']);
    const alerts = [];
    for (const client of clients.rows) {
      const recentPost = await pool.query(`SELECT scheduled_date FROM posts WHERE client_id = $1 AND scheduled_date >= CURRENT_DATE ORDER BY scheduled_date ASC LIMIT 1`, [client.id]);
      if (recentPost.rows.length === 0) {
        const existing = await pool.query(`SELECT id FROM alerts WHERE client_id = $1 AND type = 'no_scheduled' AND is_read = false`, [client.id]);
        if (existing.rows.length === 0) {
          await pool.query(`INSERT INTO alerts (client_id, type, message) VALUES ($1, 'no_scheduled', $2)`, [client.id, `No posts scheduled for ${client.name}`]);
          alerts.push({ client: client.name, type: 'no_scheduled' });
        }
      }
      const lastPost = await pool.query(`SELECT MAX(scheduled_date) as last_date FROM posts WHERE client_id = $1`, [client.id]);
      if (lastPost.rows[0]?.last_date) {
        const daysSince = Math.floor((Date.now() - new Date(lastPost.rows[0].last_date).getTime()) / 86400000);
        if (daysSince >= 5) {
          const existing = await pool.query(`SELECT id FROM alerts WHERE client_id = $1 AND type = 'inactive' AND is_read = false`, [client.id]);
          if (existing.rows.length === 0) {
            await pool.query(`INSERT INTO alerts (client_id, type, message) VALUES ($1, 'inactive', $2)`, [client.id, `${client.name} has been inactive for ${daysSince} days`]);
            alerts.push({ client: client.name, type: 'inactive' });
          }
        }
      }
    }
    res.json({ checked: true, newAlerts: alerts.length });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/dismiss-all', async (req, res) => {
  try {
    await pool.query('UPDATE alerts SET is_read = true WHERE is_read = false');
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

export default router;

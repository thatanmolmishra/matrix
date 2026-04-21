import { Router } from 'express';
import pool from '../db/pool.js';
import { authenticate } from '../middleware/auth.js';
const router = Router();
router.use(authenticate);

router.get('/', async (req, res) => {
  try {
    const { type, category } = req.query;
    let query = `SELECT cl.*, COALESCE(json_agg(json_build_object('id',t.id,'name',t.name,'color',t.color)) FILTER (WHERE t.id IS NOT NULL), '[]') as tags FROM content_library cl LEFT JOIN content_library_tags clt ON cl.id = clt.content_id LEFT JOIN tags t ON clt.tag_id = t.id`;
    const conds = [], params = [];
    if (type) { params.push(type); conds.push(`cl.type = $${params.length}`); }
    if (category) { params.push(category); conds.push(`cl.category = $${params.length}`); }
    if (conds.length) query += ' WHERE ' + conds.join(' AND ');
    query += ' GROUP BY cl.id ORDER BY cl.created_at DESC';
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/', async (req, res) => {
  try {
    const { type, content, category, tags } = req.body;
    const result = await pool.query(`INSERT INTO content_library (type, content, category) VALUES ($1,$2,$3) RETURNING *`, [type, content, category]);
    if (tags && tags.length) {
      for (const tid of tags) {
        await pool.query(`INSERT INTO content_library_tags (content_id, tag_id) VALUES ($1,$2) ON CONFLICT DO NOTHING`, [result.rows[0].id, tid]);
      }
    }
    res.status(201).json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/:id', async (req, res) => {
  try {
    const { type, content, category, tags } = req.body;
    const result = await pool.query(`UPDATE content_library SET type=$1, content=$2, category=$3 WHERE id=$4 RETURNING *`, [type, content, category, req.params.id]);
    if (tags) {
      await pool.query(`DELETE FROM content_library_tags WHERE content_id = $1`, [req.params.id]);
      for (const tid of tags) {
        await pool.query(`INSERT INTO content_library_tags (content_id, tag_id) VALUES ($1,$2)`, [req.params.id, tid]);
      }
    }
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM content_library WHERE id = $1', [req.params.id]);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

export default router;

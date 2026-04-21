import { Router } from 'express';
import multer from 'multer';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import pool from '../db/pool.js';
import { authenticate } from '../middleware/auth.js';
const __dirname = dirname(fileURLToPath(import.meta.url));
const upload = multer({ dest: join(__dirname, '../../uploads/'), limits: { fileSize: 10 * 1024 * 1024 } });
const router = Router();
router.use(authenticate);

router.get('/', async (req, res) => {
  try {
    const { client_id, status, tag_id, date_from, date_to } = req.query;
    let query = `SELECT p.*, c.name as client_name, COALESCE(json_agg(json_build_object('id',t.id,'name',t.name,'color',t.color)) FILTER (WHERE t.id IS NOT NULL), '[]') as tags FROM posts p LEFT JOIN clients c ON p.client_id = c.id LEFT JOIN post_tags pt ON p.id = pt.post_id LEFT JOIN tags t ON pt.tag_id = t.id`;
    const conditions = [];
    const params = [];
    if (client_id) { params.push(client_id); conditions.push(`p.client_id = $${params.length}`); }
    if (status) { params.push(status); conditions.push(`p.status = $${params.length}`); }
    if (date_from) { params.push(date_from); conditions.push(`p.scheduled_date >= $${params.length}`); }
    if (date_to) { params.push(date_to); conditions.push(`p.scheduled_date <= $${params.length}`); }
    if (tag_id) { params.push(tag_id); conditions.push(`pt.tag_id = $${params.length}`); }
    if (conditions.length > 0) query += ' WHERE ' + conditions.join(' AND ');
    query += ' GROUP BY p.id, c.name ORDER BY p.scheduled_date DESC NULLS LAST';
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/:id', async (req, res) => {
  try {
    const result = await pool.query(`SELECT p.*, c.name as client_name FROM posts p LEFT JOIN clients c ON p.client_id = c.id WHERE p.id = $1`, [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Post not found' });
    const tags = await pool.query(`SELECT t.* FROM tags t JOIN post_tags pt ON t.id = pt.tag_id WHERE pt.post_id = $1`, [req.params.id]);
    res.json({ ...result.rows[0], tags: tags.rows });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/', upload.single('media'), async (req, res) => {
  try {
    const { client_id, caption, scheduled_date, status, tags } = req.body;
    const media_url = req.file ? `/uploads/${req.file.filename}` : null;
    const media_filename = req.file ? req.file.originalname : null;
    const result = await pool.query(
      `INSERT INTO posts (client_id, caption, media_url, media_filename, scheduled_date, status) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [client_id, caption, media_url, media_filename, scheduled_date, status || 'draft']
    );
    if (tags) {
      const tagIds = JSON.parse(tags);
      for (const tid of tagIds) {
        await pool.query(`INSERT INTO post_tags (post_id, tag_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [result.rows[0].id, tid]);
      }
    }
    res.status(201).json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/:id', upload.single('media'), async (req, res) => {
  try {
    const { client_id, caption, scheduled_date, status, tags } = req.body;
    let query, params;
    if (req.file) {
      query = `UPDATE posts SET client_id=$1, caption=$2, media_url=$3, media_filename=$4, scheduled_date=$5, status=$6, updated_at=NOW() WHERE id=$7 RETURNING *`;
      params = [client_id, caption, `/uploads/${req.file.filename}`, req.file.originalname, scheduled_date, status, req.params.id];
    } else {
      query = `UPDATE posts SET client_id=$1, caption=$2, scheduled_date=$3, status=$4, updated_at=NOW() WHERE id=$5 RETURNING *`;
      params = [client_id, caption, scheduled_date, status, req.params.id];
    }
    const result = await pool.query(query, params);
    if (tags) {
      await pool.query(`DELETE FROM post_tags WHERE post_id = $1`, [req.params.id]);
      const tagIds = JSON.parse(tags);
      for (const tid of tagIds) {
        await pool.query(`INSERT INTO post_tags (post_id, tag_id) VALUES ($1, $2)`, [req.params.id, tid]);
      }
    }
    if (status === 'posted') {
      await pool.query(`UPDATE posts SET posted_at = NOW() WHERE id = $1`, [req.params.id]);
    }
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM posts WHERE id = $1', [req.params.id]);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

export default router;

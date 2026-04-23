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
    let query = `
      SELECT p.*, c.name as client_name, 
        COALESCE(json_agg(DISTINCT jsonb_build_object('id',t.id,'name',t.name,'color',t.color)) FILTER (WHERE t.id IS NOT NULL), '[]') as tags,
        COALESCE(json_agg(DISTINCT jsonb_build_object('id',pm.id,'media_url',pm.media_url,'media_filename',pm.media_filename)) FILTER (WHERE pm.id IS NOT NULL), '[]') as media
      FROM posts p 
      LEFT JOIN clients c ON p.client_id = c.id 
      LEFT JOIN post_tags pt ON p.id = pt.post_id 
      LEFT JOIN tags t ON pt.tag_id = t.id
      LEFT JOIN post_media pm ON p.id = pm.post_id
    `;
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
    const media = await pool.query(`SELECT * FROM post_media WHERE post_id = $1`, [req.params.id]);
    res.json({ ...result.rows[0], tags: tags.rows, media: media.rows });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/', upload.array('media', 10), async (req, res) => {
  try {
    const { client_id, caption, status, tags, linkedin_post_url } = req.body;
    let scheduled_date = req.body.scheduled_date;
    if (!scheduled_date || scheduled_date.trim() === '') scheduled_date = null;
    
    // Create the base post
    const result = await pool.query(
      `INSERT INTO posts (client_id, caption, scheduled_date, status, linkedin_post_url) VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [client_id, caption, scheduled_date, status || 'draft', linkedin_post_url || null]
    );
    const postId = result.rows[0].id;

    // Attach passed media Array
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        await pool.query(
          `INSERT INTO post_media (post_id, media_url, media_filename) VALUES ($1, $2, $3)`,
          [postId, `/uploads/${file.filename}`, file.originalname]
        );
      }
    }

    if (tags) {
      const tagIds = JSON.parse(tags);
      for (const tid of tagIds) {
        await pool.query(`INSERT INTO post_tags (post_id, tag_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [postId, tid]);
      }
    }
    res.status(201).json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/:id', upload.array('media', 10), async (req, res) => {
  try {
    const { client_id, caption, status, tags, existing_media, linkedin_post_url } = req.body;
    let scheduled_date = req.body.scheduled_date;
    if (!scheduled_date || scheduled_date.trim() === '') scheduled_date = null;
    const postId = req.params.id;
    
    // Update base post
    const result = await pool.query(
      `UPDATE posts SET client_id=$1, caption=$2, scheduled_date=$3, status=$4, linkedin_post_url=$5, updated_at=NOW() WHERE id=$6 RETURNING *`,
      [client_id, caption, scheduled_date, status, linkedin_post_url || null, postId]
    );

    // Delete removed media: Remove any post_media rows NOT included in the 'existing_media' arrays
    if (existing_media) {
      const retainedIds = JSON.parse(existing_media);
      if (retainedIds.length > 0) {
        const idList = retainedIds.map((_, i) => `$${i + 2}`).join(',');
        await pool.query(`DELETE FROM post_media WHERE post_id = $1 AND id NOT IN (${idList})`, [postId, ...retainedIds]);
      } else {
        await pool.query(`DELETE FROM post_media WHERE post_id = $1`, [postId]);
      }
    } else {
      await pool.query(`DELETE FROM post_media WHERE post_id = $1`, [postId]);
    }

    // Attach any newly uploaded files
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        await pool.query(
          `INSERT INTO post_media (post_id, media_url, media_filename) VALUES ($1, $2, $3)`,
          [postId, `/uploads/${file.filename}`, file.originalname]
        );
      }
    }

    if (tags) {
      await pool.query(`DELETE FROM post_tags WHERE post_id = $1`, [postId]);
      const tagIds = JSON.parse(tags);
      for (const tid of tagIds) {
        await pool.query(`INSERT INTO post_tags (post_id, tag_id) VALUES ($1, $2)`, [postId, tid]);
      }
    }
    
    if (status === 'posted') {
      await pool.query(`UPDATE posts SET posted_at = NOW() WHERE id = $1`, [postId]);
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

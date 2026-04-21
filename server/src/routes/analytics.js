import { Router } from 'express';
import pool from '../db/pool.js';
import { authenticate } from '../middleware/auth.js';
const router = Router();
router.use(authenticate);

router.get('/performance/:clientId', async (req, res) => {
  try {
    const result = await pool.query(`SELECT * FROM performance_snapshots WHERE client_id = $1 ORDER BY date_to ASC`, [req.params.clientId]);
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/performance', async (req, res) => {
  try {
    const { client_id, date_from, date_to, impressions, members_reached, followers } = req.body;
    const result = await pool.query(
      `INSERT INTO performance_snapshots (client_id, date_from, date_to, impressions, members_reached, followers) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [client_id, date_from, date_to, impressions || 0, members_reached || 0, followers || 0]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/post/:postId', async (req, res) => {
  try {
    const { impressions, likes, comments } = req.body;
    const eng = impressions > 0 ? ((likes + comments) / impressions * 100).toFixed(2) : 0;
    const result = await pool.query(
      `INSERT INTO post_analytics (post_id, impressions, likes, comments, engagement_rate) VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [req.params.postId, impressions, likes, comments, eng]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/post-analytics/:id', async (req, res) => {
  try {
    const { impressions, likes, comments } = req.body;
    const eng = impressions > 0 ? ((likes + comments) / impressions * 100).toFixed(2) : 0;
    const result = await pool.query(
      `UPDATE post_analytics SET impressions=$1, likes=$2, comments=$3, engagement_rate=$4, recorded_at=NOW() WHERE id=$5 RETURNING *`,
      [impressions, likes, comments, eng, req.params.id]
    );
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/post/:postId', async (req, res) => {
  try {
    const result = await pool.query(`SELECT * FROM post_analytics WHERE post_id = $1 ORDER BY recorded_at DESC`, [req.params.postId]);
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/insights/:clientId', async (req, res) => {
  try {
    const perf = await pool.query(`SELECT * FROM performance_snapshots WHERE client_id = $1 ORDER BY date_to DESC`, [req.params.clientId]);
    const client = await pool.query(`SELECT initial_followers FROM clients WHERE id = $1`, [req.params.clientId]);
    const posts = await pool.query(`
      SELECT p.id, p.caption, p.scheduled_date, pa.impressions, pa.likes, pa.comments, pa.engagement_rate,
        COALESCE(json_agg(json_build_object('name',t.name,'color',t.color)) FILTER (WHERE t.id IS NOT NULL), '[]') as tags
      FROM posts p
      LEFT JOIN post_analytics pa ON p.id = pa.post_id
      LEFT JOIN post_tags pt ON p.id = pt.post_id
      LEFT JOIN tags t ON pt.tag_id = t.id
      WHERE p.client_id = $1 AND pa.id IS NOT NULL
      GROUP BY p.id, pa.impressions, pa.likes, pa.comments, pa.engagement_rate
      ORDER BY pa.engagement_rate DESC
    `, [req.params.clientId]);

    const initial = client.rows[0]?.initial_followers || 0;
    const latest = perf.rows[0]?.followers || initial;
    const growth = latest - initial;
    const growthPct = initial > 0 ? ((growth / initial) * 100).toFixed(1) : 0;
    const avgEngagement = posts.rows.length > 0 ? (posts.rows.reduce((s, p) => s + parseFloat(p.engagement_rate || 0), 0) / posts.rows.length).toFixed(2) : 0;

    const tagPerf = {};
    posts.rows.forEach(p => {
      if (Array.isArray(p.tags)) p.tags.forEach(t => {
        if (!tagPerf[t.name]) tagPerf[t.name] = { total: 0, count: 0, color: t.color };
        tagPerf[t.name].total += parseFloat(p.engagement_rate || 0);
        tagPerf[t.name].count++;
      });
    });
    const tagInsights = Object.entries(tagPerf).map(([name, d]) => ({ name, avgEngagement: (d.total / d.count).toFixed(2), count: d.count, color: d.color })).sort((a, b) => b.avgEngagement - a.avgEngagement);

    res.json({
      followerGrowth: growth, growthPercent: growthPct, currentFollowers: latest,
      avgEngagement, bestPost: posts.rows[0] || null, worstPost: posts.rows[posts.rows.length - 1] || null,
      totalPosts: posts.rows.length, tagInsights, performanceHistory: perf.rows
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/dashboard-stats', async (req, res) => {
  try {
    const clients = await pool.query('SELECT COUNT(*) as count FROM clients');
    const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
    const postsThisMonth = await pool.query(`SELECT COUNT(*) as count FROM posts WHERE created_at >= $1`, [monthStart]);
    const scheduled = await pool.query(`SELECT p.*, c.name as client_name FROM posts p LEFT JOIN clients c ON p.client_id = c.id WHERE p.status = 'scheduled' AND p.scheduled_date >= CURRENT_DATE ORDER BY p.scheduled_date ASC LIMIT 10`);
    const recentAlerts = await pool.query(`SELECT a.*, c.name as client_name FROM alerts a LEFT JOIN clients c ON a.client_id = c.id WHERE a.is_read = false ORDER BY a.created_at DESC LIMIT 10`);
    const totalFollowers = await pool.query(`SELECT SUM(followers) as total FROM (SELECT DISTINCT ON (client_id) followers FROM performance_snapshots ORDER BY client_id, date_to DESC) sub`);
    const pendingTasks = await pool.query(`SELECT COUNT(*) as count FROM tasks WHERE status != 'complete'`);
    res.json({
      totalClients: parseInt(clients.rows[0].count),
      postsThisMonth: parseInt(postsThisMonth.rows[0].count),
      upcomingPosts: scheduled.rows,
      alerts: recentAlerts.rows,
      totalFollowers: parseInt(totalFollowers.rows[0].total || 0),
      pendingTasks: parseInt(pendingTasks.rows[0].count)
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

export default router;

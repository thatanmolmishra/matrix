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

router.put('/performance/:id', async (req, res) => {
  try {
    const { date_from, date_to, impressions, members_reached, followers } = req.body;
    const result = await pool.query(
      `UPDATE performance_snapshots SET date_from=$1, date_to=$2, impressions=$3, members_reached=$4, followers=$5 WHERE id=$6 RETURNING *`,
      [date_from, date_to, impressions || 0, members_reached || 0, followers || 0, req.params.id]
    );
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/performance/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM performance_snapshots WHERE id=$1', [req.params.id]);
    res.json({ success: true });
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
    const { client_id } = req.query;
    
    let clientsCount, postsThisMonth, scheduled, recentAlerts, totalFollowers, pendingTasks;
    const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
    
    if (client_id) {
      clientsCount = 1;
      const pm = await pool.query(`SELECT COUNT(*) as count FROM posts WHERE created_at >= $1 AND client_id = $2`, [monthStart, client_id]);
      postsThisMonth = pm.rows[0].count;
      
      const sc = await pool.query(`SELECT p.*, c.name as client_name FROM posts p LEFT JOIN clients c ON p.client_id = c.id WHERE p.status = 'scheduled' AND p.scheduled_date >= CURRENT_DATE AND p.client_id = $1 ORDER BY p.scheduled_date ASC LIMIT 10`, [client_id]);
      scheduled = sc.rows;
      
      const ra = await pool.query(`SELECT a.*, c.name as client_name FROM alerts a LEFT JOIN clients c ON a.client_id = c.id WHERE a.is_read = false AND a.client_id = $1 ORDER BY a.created_at DESC LIMIT 10`, [client_id]);
      recentAlerts = ra.rows;
      
      const tf = await pool.query(`SELECT followers as total FROM performance_snapshots WHERE client_id = $1 ORDER BY date_to DESC LIMIT 1`, [client_id]);
      totalFollowers = tf.rows[0]?.total || 0;
      
      const pt = await pool.query(`SELECT COUNT(*) as count FROM tasks WHERE status != 'complete' AND client_id = $1`, [client_id]);
      pendingTasks = pt.rows[0].count;
    } else {
      const cQuery = await pool.query('SELECT COUNT(*) as count FROM clients');
      clientsCount = cQuery.rows[0].count;
      
      const pm = await pool.query(`SELECT COUNT(*) as count FROM posts WHERE created_at >= $1`, [monthStart]);
      postsThisMonth = pm.rows[0].count;
      
      const sc = await pool.query(`SELECT p.*, c.name as client_name FROM posts p LEFT JOIN clients c ON p.client_id = c.id WHERE p.status = 'scheduled' AND p.scheduled_date >= CURRENT_DATE ORDER BY p.scheduled_date ASC LIMIT 10`);
      scheduled = sc.rows;
      
      const ra = await pool.query(`SELECT a.*, c.name as client_name FROM alerts a LEFT JOIN clients c ON a.client_id = c.id WHERE a.is_read = false ORDER BY a.created_at DESC LIMIT 10`);
      recentAlerts = ra.rows;
      
      const tf = await pool.query(`SELECT SUM(followers) as total FROM (SELECT DISTINCT ON (client_id) followers FROM performance_snapshots ORDER BY client_id, date_to DESC) sub`);
      totalFollowers = tf.rows[0]?.total || 0;
      
      const pt = await pool.query(`SELECT COUNT(*) as count FROM tasks WHERE status != 'complete'`);
      pendingTasks = pt.rows[0].count;
    }

    // Fetch impression history for the last 30 days
    let impressionHistory;
    if (client_id) {
      const ih = await pool.query(`SELECT date_to, impressions FROM performance_snapshots WHERE client_id = $1 ORDER BY date_to DESC LIMIT 30`, [client_id]);
      impressionHistory = ih.rows.map(r => ({ ...r, impressions: parseInt(r.impressions || 0) })).reverse();
    } else {
      const ih = await pool.query(`SELECT date_to, SUM(impressions) as impressions FROM performance_snapshots GROUP BY date_to ORDER BY date_to DESC LIMIT 30`);
      impressionHistory = ih.rows.map(r => ({ ...r, impressions: parseInt(r.impressions || 0) })).reverse();
    }

    // Fetch payment overview
    let paymentStats;
    if (client_id) {
      const ps = await pool.query(`SELECT SUM(amount_expected) as expected, SUM(amount_received) as received FROM client_payments WHERE client_id = $1`, [client_id]);
      paymentStats = { expected: parseFloat(ps.rows[0].expected || 0), received: parseFloat(ps.rows[0].received || 0) };
    } else {
      const ps = await pool.query(`SELECT SUM(amount_expected) as expected, SUM(amount_received) as received FROM client_payments`);
      paymentStats = { expected: parseFloat(ps.rows[0].expected || 0), received: parseFloat(ps.rows[0].received || 0) };
    }

    res.json({
      totalClients: parseInt(clientsCount),
      postsThisMonth: parseInt(postsThisMonth),
      upcomingPosts: scheduled,
      alerts: recentAlerts,
      totalFollowers: parseInt(totalFollowers),
      pendingTasks: parseInt(pendingTasks),
      impressionHistory,
      paymentStats
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

export default router;

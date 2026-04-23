import pg from 'pg';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: join(__dirname, '../../.env') });

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

const seed = async () => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Clear existing data (Optional, but good for clean seeding)
    console.log('Cleaning existing data...');
    await client.query('DELETE FROM client_payments');
    await client.query('DELETE FROM post_analytics');
    await client.query('DELETE FROM post_media');
    await client.query('DELETE FROM post_tags');
    await client.query('DELETE FROM posts');
    await client.query('DELETE FROM performance_snapshots');
    await client.query('DELETE FROM tasks');
    await client.query('DELETE FROM alerts');
    await client.query('DELETE FROM clients');
    await client.query('DELETE FROM tags');

    // 2. Insert Tags
    console.log('Seeding tags...');
    const tags = [
      { name: 'Viral', color: '#FF4500' },
      { name: 'Educational', color: '#1E90FF' },
      { name: 'Branding', color: '#32CD32' },
      { name: 'Promotion', color: '#9932CC' }
    ];
    const tagIds = [];
    for (const t of tags) {
      const res = await client.query('INSERT INTO tags (name, color) VALUES ($1, $2) RETURNING id', [t.name, t.color]);
      tagIds.push(res.rows[0].id);
    }

    // 3. Insert Clients
    console.log('Seeding clients...');
    const clientsData = [
      { name: 'Mitresh Sharma', color: '#0A66C2', followers: 12500, notes: 'Focus on scaling personal brand and tech leadership content.' },
      { name: 'Vikas phadnis', color: '#FF9500', followers: 8400, notes: 'Corporate strategy and business growth posts.' },
      { name: 'One Media Productions', color: '#E4405F', followers: 25000, notes: 'Visual-heavy content, behind-the-scenes film shots.' },
      { name: 'Tejus Dharampaln', color: '#25D366', followers: 5200, notes: 'Fitness and lifestyle coaching.' },
      { name: 'Abhimanyu', color: '#737373', followers: 3100, notes: 'Budding entrepreneur, daily updates.' },
      { name: 'Himanshu Jindal', color: '#0077B5', followers: 15600, notes: 'Fintech insights and data science.' },
      { name: 'Aman Garg', color: '#BD081C', followers: 9200, notes: 'Real estate and property management.' }
    ];
    const clientIds = [];
    for (const c of clientsData) {
      const res = await client.query(
        'INSERT INTO clients (name, initial_followers, notes, status, expect_growth, expect_reach) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id',
        [c.name, c.followers, c.notes, 'active', true, true]
      );
      clientIds.push(res.rows[0].id);
    }

    // 4. Insert Posts & Media & Analytics
    console.log('Seeding posts and analytics...');
    const now = new Date();
    for (let i = 0; i < clientIds.length; i++) {
      const cid = clientIds[i];
      
      // Create some historical posts (posted)
      for (let j = 1; j <= 5; j++) {
        const postDate = new Date(now);
        postDate.setDate(now.getDate() - (j * 3));
        
        const res = await client.query(
          'INSERT INTO posts (client_id, caption, scheduled_date, status, posted_at, linkedin_post_url) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id',
          [cid, `Seeded post #${j} for client ${i+1}. Sharing some key insights on the industry. #Growth #Matrix`, postDate, 'posted', postDate, 'https://linkedin.com/feed/']
        );
        const pid = res.rows[0].id;
        
        // Add one tag randomly
        await client.query('INSERT INTO post_tags (post_id, tag_id) VALUES ($1, $2)', [pid, tagIds[Math.floor(Math.random() * tagIds.length)]]);
        
        // Add analytics for posted items
        await client.query(
          'INSERT INTO post_analytics (post_id, impressions, likes, comments, engagement_rate) VALUES ($1, $2, $3, $4, $5)',
          [pid, Math.floor(1000 + (Math.random() * 5000)), Math.floor(50 + (Math.random() * 200)), Math.floor(10 + (Math.random() * 50)), (3.5 + Math.random()).toFixed(2)]
        );
      }

      // Create some scheduled posts
      for (let j = 1; j <= 2; j++) {
        const schedDate = new Date(now);
        schedDate.setDate(now.getDate() + (j * 2));
        await client.query(
          'INSERT INTO posts (client_id, caption, scheduled_date, status) VALUES ($1, $2, $3, $4)',
          [cid, `Upcoming scheduled post #${j}. Stay tuned for updates!`, schedDate, 'scheduled']
        );
      }
    }

    // 5. Insert Performance Snapshots (for Charts)
    console.log('Seeding performance snapshots...');
    for (let i = 0; i < clientIds.length; i++) {
      const cid = clientIds[i];
      for (let j = 0; j < 30; j++) {
        const snapDate = new Date(now);
        snapDate.setDate(now.getDate() - (30 - j));
        await client.query(
          'INSERT INTO performance_snapshots (client_id, date_from, date_to, impressions, followers, members_reached) VALUES ($1, $2, $3, $4, $5, $6)',
          [cid, snapDate, snapDate, Math.floor(2000 + (j * 100) + (Math.random() * 500)), Math.floor(5000 + (j * 10)), Math.floor(1500 + (j * 50))]
        );
      }
    }

    // 6. Insert Payments
    console.log('Seeding payments...');
    const months = ['January 2026', 'February 2026', 'March 2026', 'April 2026'];
    for (const cid of clientIds) {
      for (let m = 0; m < months.length; m++) {
        const expected = Math.floor(15000 + (Math.random() * 10000));
        const received = m < months.length - 1 ? expected : (Math.random() > 0.5 ? expected : 0);
        const isPaid = received >= expected;
        const dueDate = new Date(2026, m, 10);

        await client.query(
          'INSERT INTO client_payments (client_id, month_year, due_date, amount_expected, amount_received, is_paid) VALUES ($1, $2, $3, $4, $5, $6)',
          [cid, months[m], dueDate, expected, received, isPaid]
        );
      }
    }

    // 7. Insert some Tasks & Alerts
    console.log('Seeding tasks and alerts...');
    for (const cid of clientIds) {
      await client.query('INSERT INTO tasks (client_id, title, deadline, status, priority) VALUES ($1, $2, $3, $4, $5)', 
        [cid, 'Onboard new team members', now, 'todo', 1]);
      await client.query('INSERT INTO alerts (client_id, type, message) VALUES ($1, $2, $3)', 
        [cid, 'Performance Drop', 'Reach has decreased by 15% compared to last week. Check post frequency.']);
    }

    await client.query('COMMIT');
    console.log('✅ Database seeded successfully with high-fidelity agency data!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Seeding failed:', err);
  } finally {
    client.release();
    pool.end();
  }
};

seed();

import pg from 'pg';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: join(__dirname, '../../.env') });

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

const runDummy = async () => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    
    // Check for clients, or create one
    let cid;
    const clRes = await client.query('SELECT id FROM clients LIMIT 1');
    if (clRes.rows.length > 0) {
      cid = clRes.rows[0].id;
    } else {
      const res = await client.query(
        'INSERT INTO clients (name, initial_followers, notes, status, expect_growth, expect_reach) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id',
        ['System Dummy Client', 1000, 'Created for testing everything.', 'active', true, true]
      );
      cid = res.rows[0].id;
    }

    const now = new Date();

    console.log('Inserting dummy payments...');
    for (let i = 1; i <= 5; i++) {
        await client.query(
            'INSERT INTO client_payments (client_id, title, month_year, due_date, amount_expected, amount_received, is_paid) VALUES ($1, $2, $3, $4, $5, $6, $7)',
            [cid, `Test Payment #${i}`, `May 2026`, now, 5000 + i*1000, 5000, false]
        );
    }

    console.log('Inserting dummy posts...');
    for (let i = 1; i <= 5; i++) {
        await client.query(
          'INSERT INTO posts (client_id, caption, scheduled_date, status) VALUES ($1, $2, $3, $4)',
          [cid, `Test Post #${i} content to verify functionalities.`, now, 'draft']
        );
    }

    console.log('Inserting dummy tasks...');
    for (let i = 1; i <= 5; i++) {
      await client.query('INSERT INTO tasks (client_id, title, deadline, status, priority) VALUES ($1, $2, $3, $4, $5)', 
        [cid, `Test Task #${i} for verification`, now, 'todo', 1]);
    }

    await client.query('COMMIT');
    console.log('✅ Dummy entries inserted successfully!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Failed:', err);
  } finally {
    client.release();
    pool.end();
  }
};

runDummy();

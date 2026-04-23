import pg from 'pg';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: join(__dirname, '../.env') });

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

async function test() {
  const client = await pool.connect();
  try {
    const p = await client.query('SELECT id FROM posts LIMIT 1');
    if (p.rows.length > 0) {
      console.log('Trying to delete post:', p.rows[0].id);
      await client.query('DELETE FROM posts WHERE id = $1', [p.rows[0].id]);
      console.log('Delete succeeded.');
    } else {
      console.log('No posts to delete.');
    }
  } catch(e) {
    console.error('Delete failed with error:', e);
  } finally {
    client.release();
    pool.end();
  }
}
test();

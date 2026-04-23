import pg from 'pg';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: join(__dirname, '../../.env') });

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

const runMigration = async () => {
  const client = await pool.connect();
  try {
    await client.query('ALTER TABLE posts ADD COLUMN IF NOT EXISTS linkedin_post_url VARCHAR(1000)');
    console.log('Successfully added linkedin_post_url to posts');
  } catch (err) {
    console.error('Migration failed:', err);
  } finally {
    client.release();
    pool.end();
  }
};

runMigration();

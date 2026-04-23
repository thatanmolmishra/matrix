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
    await client.query('BEGIN');
    
    // Create the post_media table
    await client.query(`
      CREATE TABLE IF NOT EXISTS post_media (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
        media_url VARCHAR(500) NOT NULL,
        media_filename VARCHAR(255) NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // Migrate any existing media fields to the new table securely, avoiding duplicates if already run
    await client.query(`
      INSERT INTO post_media (post_id, media_url, media_filename)
      SELECT id, media_url, media_filename
      FROM posts
      WHERE media_url IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM post_media pm WHERE pm.post_id = posts.id
      )
    `);

    await client.query('COMMIT');
    console.log('Post media migration completed successfully!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Migration failed:', err);
  } finally {
    client.release();
    pool.end();
  }
};

runMigration();

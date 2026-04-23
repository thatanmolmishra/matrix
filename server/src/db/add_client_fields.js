import pg from 'pg';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: join(__dirname, '../../.env') });

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

const migrate = async () => {
  const client = await pool.connect();
  try {
    console.log('🚀 Adding color and profile_picture_url to clients...');
    await client.query('ALTER TABLE clients ADD COLUMN IF NOT EXISTS color VARCHAR(7) DEFAULT \'#0a66c2\'');
    await client.query('ALTER TABLE clients ADD COLUMN IF NOT EXISTS profile_picture_url VARCHAR(500)');
    console.log('✅ Columns added successfully');
  } catch (err) {
    console.error('❌ Migration failed:', err.message);
  } finally {
    client.release();
    await pool.end();
  }
};

migrate();

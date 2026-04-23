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
    
    // Check if column exists first
    const check = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name='client_payments' AND column_name='title'
    `);

    if (check.rows.length === 0) {
      await client.query(`ALTER TABLE client_payments ADD COLUMN title VARCHAR(255);`);
      console.log('✅ Added title column to client_payments');
    } else {
      console.log('ℹ️ Title column already exists');
    }

    await client.query('COMMIT');
    console.log('Migration completed successfully!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Migration failed:', err);
  } finally {
    client.release();
    pool.end();
  }
};

runMigration();

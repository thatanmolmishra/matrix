import pg from 'pg';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: join(__dirname, '../../.env') });

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

const CLIENT_SEEDS = [
  { name: 'Mitresh Sharma', color: '#E16745' },
  { name: 'Vikas phadnis', color: '#0A66C2' },
  { name: 'one media productions', color: '#057642' },
  { name: 'Tejus Dharampaln', color: '#7E57C2' },
  { name: 'abhimanyu', color: '#E7A33E' },
  { name: 'himanshu jindal', color: '#00838F' },
  { name: 'aman garg', color: '#D81B60' }
];

const migrateAndSeed = async () => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    
    // Check and add new columns to clients
    await client.query(`
      ALTER TABLE clients 
      ADD COLUMN IF NOT EXISTS color VARCHAR(7) DEFAULT '#0A66C2',
      ADD COLUMN IF NOT EXISTS total_deal_amount DECIMAL(12,2) DEFAULT 0,
      ADD COLUMN IF NOT EXISTS advance_paid DECIMAL(12,2) DEFAULT 0,
      ADD COLUMN IF NOT EXISTS payment_status VARCHAR(50) DEFAULT 'unpaid',
      ADD COLUMN IF NOT EXISTS client_notes TEXT;
    `);

    // Seed the fixed clients
    for (const c of CLIENT_SEEDS) {
      // Check if client exists
      const res = await client.query('SELECT id FROM clients WHERE name = $1', [c.name]);
      if (res.rows.length === 0) {
        // Insert new client
        await client.query(
          `INSERT INTO clients (name, color, start_date) VALUES ($1, $2, NOW())`,
          [c.name, c.color]
        );
        console.log(`Added client: ${c.name}`);
      } else {
        // Just update color
        await client.query(
          `UPDATE clients SET color = $1 WHERE id = $2`,
          [c.color, res.rows[0].id]
        );
      }
    }

    await client.query('COMMIT');
    console.log('Migration and seeding completed successfully!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Migration failed:', err);
  } finally {
    client.release();
    pool.end();
  }
};

migrateAndSeed();

import pg from 'pg';
import bcryptjs from 'bcryptjs';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: join(__dirname, '../../.env') });
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const seed = async () => {
  const client = await pool.connect();
  try {
    const hash = await bcryptjs.hash(process.env.ADMIN_PASSWORD, 12);
    await client.query(`INSERT INTO admins (email, password_hash) VALUES ($1, $2) ON CONFLICT (email) DO UPDATE SET password_hash = $2`, [process.env.ADMIN_EMAIL, hash]);
    const defaultTags = [
      { name: 'Motivation', color: '#f59e0b' },
      { name: 'Hiring', color: '#3b82f6' },
      { name: 'Story', color: '#8b5cf6' },
      { name: 'Educational', color: '#10b981' },
      { name: 'Thought Leadership', color: '#ec4899' },
      { name: 'Case Study', color: '#06b6d4' },
    ];
    for (const tag of defaultTags) {
      await client.query(`INSERT INTO tags (name, color) VALUES ($1, $2) ON CONFLICT (name) DO NOTHING`, [tag.name, tag.color]);
    }
    console.log('✅ Seed completed: admin + default tags created');
  } catch (err) {
    console.error('❌ Seed failed:', err.message);
  } finally {
    client.release();
    await pool.end();
  }
};
seed();

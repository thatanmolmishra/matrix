import { Router } from 'express';
import pool from '../db/pool.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

// Get payments (globally or for a specific client)
router.get('/', async (req, res) => {
  try {
    const { client_id } = req.query;
    let query, params;

    if (client_id) {
      query = `
        SELECT p.*, c.name as client_name, c.color as client_color 
        FROM client_payments p 
        LEFT JOIN clients c ON p.client_id = c.id 
        WHERE p.client_id = $1 
        ORDER BY COALESCE(p.due_date, p.created_at) ASC
      `;
      params = [client_id];
    } else {
      query = `
        SELECT p.*, c.name as client_name, c.color as client_color 
        FROM client_payments p 
        LEFT JOIN clients c ON p.client_id = c.id 
        ORDER BY COALESCE(p.due_date, p.created_at) ASC
      `;
      params = [];
    }

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create a new monthly payment schedule
router.post('/', async (req, res) => {
  try {
    const { client_id, title, month_year, due_date, amount_expected, amount_received, is_paid, notes } = req.body;
    let final_date = due_date;
    if (!final_date || final_date.trim() === '') final_date = null;

    const result = await pool.query(
      `INSERT INTO client_payments (client_id, title, month_year, due_date, amount_expected, amount_received, is_paid, notes) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [client_id, title || '', month_year, final_date, amount_expected || 0, amount_received || 0, is_paid || false, notes || '']
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update an existing payment schedule
router.put('/:id', async (req, res) => {
  try {
    const { title, month_year, due_date, amount_expected, amount_received, is_paid, notes } = req.body;
    let final_date = due_date;
    if (!final_date || final_date.trim() === '') final_date = null;

    const result = await pool.query(
      `UPDATE client_payments 
       SET title=$1, month_year=$2, due_date=$3, amount_expected=$4, amount_received=$5, is_paid=$6, notes=$7, updated_at=NOW() 
       WHERE id=$8 RETURNING *`,
      [title || '', month_year, final_date, amount_expected || 0, amount_received || 0, is_paid || false, notes || '', req.params.id]
    );
    
    if (result.rows.length === 0) return res.status(404).json({ error: 'Payment record not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete a payment schedule
router.delete('/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM client_payments WHERE id = $1', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;

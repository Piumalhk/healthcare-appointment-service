import { Router } from 'express';
import { query } from '../db.js';
import { asyncHandler, parseId, text } from '../http.js';

const router = Router();
const cols = `id, full_name AS "fullName", specialty, hospital_room AS "room",
              consultation_fee::float AS fee, bio`;

// GET /api/doctors?specialty=Cardiology&q=nimali
router.get('/doctors', asyncHandler(async (req, res) => {
  const specialty = text(req.query.specialty);
  const q = text(req.query.q);
  if (specialty.length > 80 || q.length > 100) return res.status(400).json({ error: 'Search text is too long' });
  const params = [];
  let where = '';
  if (specialty) { params.push(specialty); where += ` AND specialty = $${params.length}`; }
  if (q) { params.push(`%${q}%`); where += ` AND full_name ILIKE $${params.length}`; }
  const { rows } = await query(`SELECT ${cols} FROM doctors WHERE TRUE ${where} ORDER BY full_name`, params);
  res.json(rows);
}));

// GET /api/doctors/:id
router.get('/doctors/:id', asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid doctor id' });
  const { rows } = await query(`SELECT ${cols} FROM doctors WHERE id=$1`, [id]);
  if (!rows[0]) return res.status(404).json({ error: 'Doctor not found' });
  res.json(rows[0]);
}));

// GET /api/specialties
router.get('/specialties', asyncHandler(async (_req, res) => {
  const { rows } = await query('SELECT DISTINCT specialty FROM doctors ORDER BY specialty');
  res.json(rows.map((r) => r.specialty));
}));

export default router;

import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { query } from '../db.js';
import { signToken, requireAuth } from '../auth.js';
import { asyncHandler, text } from '../http.js';

const router = Router();
const emailOk = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length <= 150;
const phoneOk = (p) => /^\+?[0-9 ()-]{7,20}$/.test(p);

// POST /api/auth/register
router.post('/register', asyncHandler(async (req, res) => {
  const body = req.body || {};
  const fullName = text(body.fullName);
  const email = text(body.email).toLowerCase();
  const phone = text(body.phone);
  const { password } = body;
  if (fullName.length < 2 || fullName.length > 100) return res.status(400).json({ error: 'Full name must be 2-100 characters' });
  if (!emailOk(email)) return res.status(400).json({ error: 'A valid email is required' });
  if (phone && !phoneOk(phone)) return res.status(400).json({ error: 'Phone number is not valid' });
  if (typeof password !== 'string' || password.length < 6 || password.length > 72)
    return res.status(400).json({ error: 'Password must be 6-72 characters' });
  try {
    const hash = await bcrypt.hash(password, 10);
    const { rows } = await query(
      `INSERT INTO users (full_name,email,password_hash,phone) VALUES ($1,$2,$3,$4)
       RETURNING id, full_name AS "fullName", email, phone`,
      [fullName, email, hash, phone || null]
    );
    res.status(201).json({ token: signToken(rows[0]), user: rows[0] });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Email is already registered' });
    throw err;
  }
}));

// POST /api/auth/login
router.post('/login', asyncHandler(async (req, res) => {
  const email = text(req.body?.email).toLowerCase();
  const { password } = req.body || {};
  if (!emailOk(email) || typeof password !== 'string' || !password)
    return res.status(400).json({ error: 'Email and password are required' });
  const { rows } = await query('SELECT * FROM users WHERE email=$1', [email]);
  const u = rows[0];
  if (!u || !(await bcrypt.compare(password, u.password_hash)))
    return res.status(401).json({ error: 'Incorrect email or password' });
  const user = { id: u.id, fullName: u.full_name, email: u.email, phone: u.phone };
  res.json({ token: signToken(user), user });
}));

// GET /api/auth/me
router.get('/me', requireAuth, asyncHandler(async (req, res) => {
  const { rows } = await query('SELECT id, full_name AS "fullName", email, phone FROM users WHERE id=$1', [req.user.id]);
  if (!rows[0]) return res.status(404).json({ error: 'User not found' });
  res.json(rows[0]);
}));

export default router;

import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { query } from '../db.js';
import { signToken, requireAuth } from '../auth.js';
import { asyncHandler, text } from '../http.js';

const router = Router();
const emailOk = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length <= 150;
const phoneOk = (p) => /^\+?[0-9 ()-]{7,20}$/.test(p);


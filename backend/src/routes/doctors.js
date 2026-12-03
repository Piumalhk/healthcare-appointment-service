import { Router } from 'express';
import { query } from '../db.js';
import { asyncHandler, parseId, text } from '../http.js';

const router = Router();
const cols = `id, full_name AS "fullName", specialty, hospital_room AS "room",
              consultation_fee::float AS fee, bio`;


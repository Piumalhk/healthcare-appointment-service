import { Router } from 'express';
import { query } from '../db.js';
import { requireAuth } from '../auth.js';
import { asyncHandler, parseId } from '../http.js';
import { ALL_SLOTS, isValidDate, isWeekend, isPastDate, isPastSlot } from '../slots.js';
import { checkAvailability, SoapFault } from '../soap/client.js';

const router = Router();
router.use(requireAuth);

const MAX_REASON = 500;

const select = `SELECT a.id, a.doctor_id AS "doctorId", d.full_name AS "doctorName", d.specialty,
  d.hospital_room AS room, to_char(a.appointment_date,'YYYY-MM-DD') AS date,
  to_char(a.start_time,'HH24:MI') AS time, a.reason, a.status
  FROM appointments a JOIN doctors d ON d.id = a.doctor_id`;

function validateSlot(date, time) {
  if (!isValidDate(date)) return 'Date must be a real date in YYYY-MM-DD format';
  if (isPastDate(date)) return 'Cannot book a date in the past';
  if (isWeekend(date)) return 'The clinic is closed on weekends';
  if (!ALL_SLOTS.includes(time)) return 'Invalid time slot';
  if (isPastSlot(date, time)) return 'That time has already passed';
  return null;
}

function validateReason(reason) {
  if (reason === undefined || reason === null || reason === '') return null;
  if (typeof reason !== 'string') return 'Reason must be text';
  if (reason.length > MAX_REASON) return `Reason must be at most ${MAX_REASON} characters`;
  return null;
}

// Asks the SOAP service (CheckAvailability) for the free slots.
// Returns the slot list, or null after sending an error response for a SOAP fault.
async function freeSlotsViaSoap(res, doctorId, date) {
  try {
    return await checkAvailability(doctorId, date);
  } catch (err) {
    if (!(err instanceof SoapFault)) throw err;
    res.status(err.message === 'Doctor not found' ? 404 : 400).json({ error: err.message });
    return null;
  }
}

// GET /api/appointments  -> my appointments
router.get('/', asyncHandler(async (req, res) => {
  // Appointments whose time has passed are marked COMPLETED
  await query(
    `UPDATE appointments SET status='COMPLETED'
     WHERE user_id=$1 AND status='BOOKED' AND appointment_date + start_time < LOCALTIMESTAMP`,
    [req.user.id]
  );
  const { rows } = await query(`${select} WHERE a.user_id=$1 ORDER BY a.appointment_date DESC, a.start_time DESC`, [req.user.id]);
  res.json(rows);
}));

// POST /api/appointments  -> book
router.post('/', asyncHandler(async (req, res) => {
  const { doctorId, date, time, reason } = req.body || {};
  if (!Number.isInteger(doctorId) || doctorId < 1) return res.status(400).json({ error: 'doctorId must be a positive integer' });
  const problem = validateSlot(date, time) || validateReason(reason);
  if (problem) return res.status(400).json({ error: problem });

  // Service integration: REST -> SOAP CheckAvailability
  const free = await freeSlotsViaSoap(res, doctorId, date);
  if (!free) return;
  if (!free.includes(time)) return res.status(409).json({ error: 'That time slot is not available' });

  try {
    const ins = await query(
      `INSERT INTO appointments (user_id,doctor_id,appointment_date,start_time,reason)
       VALUES ($1,$2,$3,$4,$5) RETURNING id`,
      [req.user.id, doctorId, date, time, reason?.trim() || null]
    );
    const { rows } = await query(`${select} WHERE a.id=$1`, [ins.rows[0].id]);
    res.status(201).json(rows[0]);
  } catch (err) {
    // The unique index still guards against two patients booking at the same moment
    if (err.code === '23505') return res.status(409).json({ error: 'That time slot has just been taken' });
    throw err;
  }
}));

// PUT /api/appointments/:id  -> reschedule / edit reason
router.put('/:id', asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid appointment id' });
  const { date, time, reason } = req.body || {};
  const problem = validateSlot(date, time) || validateReason(reason);
  if (problem) return res.status(400).json({ error: problem });

  const cur = await query(
    `SELECT doctor_id, to_char(appointment_date,'YYYY-MM-DD') AS date, to_char(start_time,'HH24:MI') AS time
     FROM appointments WHERE id=$1 AND user_id=$2 AND status='BOOKED'`,
    [id, req.user.id]
  );
  const appt = cur.rows[0];
  if (!appt) return res.status(404).json({ error: 'Active appointment not found' });

  // Only a changed slot needs checking (the current slot is taken by this appointment)
  if (appt.date !== date || appt.time !== time) {
    const free = await freeSlotsViaSoap(res, appt.doctor_id, date); // REST -> SOAP
    if (!free) return;
    if (!free.includes(time)) return res.status(409).json({ error: 'That time slot is not available' });
  }

  try {
    await query(
      `UPDATE appointments SET appointment_date=$1, start_time=$2, reason=$3
       WHERE id=$4 AND user_id=$5 AND status='BOOKED'`,
      [date, time, reason?.trim() || null, id, req.user.id]
    );
    const { rows } = await query(`${select} WHERE a.id=$1`, [id]);
    res.json(rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'That time slot is already taken' });
    throw err;
  }
}));

// DELETE /api/appointments/:id  -> cancel (soft delete, status = CANCELLED)
router.delete('/:id', asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid appointment id' });
  const upd = await query(
    `UPDATE appointments SET status='CANCELLED' WHERE id=$1 AND user_id=$2 AND status='BOOKED' RETURNING id`,
    [id, req.user.id]
  );
  if (!upd.rows[0]) return res.status(404).json({ error: 'Active appointment not found' });
  res.json({ message: 'Appointment cancelled', id });
}));

export default router;

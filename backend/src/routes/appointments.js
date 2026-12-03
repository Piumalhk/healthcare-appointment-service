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


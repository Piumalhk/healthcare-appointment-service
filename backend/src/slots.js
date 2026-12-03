import { query } from './db.js';

// Clinic hours: 09:00 - 16:30, 30-minute slots, Monday to Friday
export const ALL_SLOTS = [];
for (let h = 9; h < 17; h++) {
  ALL_SLOTS.push(`${String(h).padStart(2, '0')}:00`, `${String(h).padStart(2, '0')}:30`);
}

const pad = (n) => String(n).padStart(2, '0');
const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const nowTime = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };

// A real calendar date in YYYY-MM-DD form (rejects impossible dates such as 2027-02-31)
export function isValidDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export const isWeekend = (s) => [0, 6].includes(new Date(`${s}T00:00:00`).getDay());
export const isPastDate = (s) => s < today();
// True when the slot has already started (earlier date, or earlier time today)
export const isPastSlot = (date, time) => date < today() || (date === today() && time <= nowTime());

export async function getAvailableSlots(doctorId, date) {
  if (isWeekend(date)) return [];
  const { rows } = await query(
    `SELECT to_char(start_time,'HH24:MI') AS t FROM appointments
     WHERE doctor_id=$1 AND appointment_date=$2 AND status='BOOKED'`,
    [doctorId, date]
  );
  const taken = new Set(rows.map((r) => r.t));
  return ALL_SLOTS.filter((s) => !taken.has(s) && !isPastSlot(date, s));
}

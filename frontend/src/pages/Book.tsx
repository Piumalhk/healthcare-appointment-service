import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import type { DoctorInfoResult } from '../types';

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export default function Book() {
  const doctorId = Number(useParams().doctorId);
  const nav = useNavigate();
  const [doctor, setDoctor] = useState<DoctorInfoResult | null>(null);
  const [date, setDate] = useState('');
  const [slots, setSlots] = useState<string[] | null>(null);
  const [time, setTime] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // SOAP call #1: GetDoctorInfo
  useEffect(() => { api.getDoctorInfo(doctorId).then(setDoctor).catch((e) => setError(e.message)); }, [doctorId]);

  // SOAP call #2: CheckAvailability (runs whenever the date changes)
  useEffect(() => {
    if (!date) return;
    setTime(''); setSlots(null); setError('');
    api.checkAvailability(doctorId, date).then((r) => setSlots(r.slots)).catch((e) => setError(e.message));
  }, [date, doctorId]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (!date) return setError('Please choose a date');
    if (!time) return setError('Please choose a time slot');
    setBusy(true);
    try {
      // REST call: POST /api/appointments
      await api.book({ doctorId, date, time, reason });
      nav('/appointments');
    } catch (err) {
      setError((err as Error).message);
      api.checkAvailability(doctorId, date).then((r) => setSlots(r.slots)).catch(() => {});
    } finally { setBusy(false); }
  }

  return (
    <form className="card form booking-form" onSubmit={submit}>
      <Link to="/doctors" className="back-link">&larr; Back to specialists</Link>
      <div className="page-heading">
        <span className="eyebrow">YOUR NEXT STEP</span>
        <h1>Book an appointment</h1>
        <p className="muted">Choose a time that works for you. We’ll take it from here.</p>
      </div>
      {doctor && (
        <div className="info doctor-summary">
          <div className="avatar">{doctor.fullName.split(' ').slice(-1)[0][0]}</div>
          <div><strong>{doctor.fullName}</strong><span>{doctor.specialty} · {doctor.room}</span></div>
          <strong className="summary-fee">{doctor.fee}</strong>
        </div>
      )}
      {error && <div className="alert error">{error}</div>}
      <label>Appointment date<input type="date" min={today()} value={date} onChange={(e) => setDate(e.target.value)} /></label>

      {date && slots === null && !error && <p className="muted">Checking availability (SOAP)...</p>}
      {slots && slots.length === 0 && <div className="alert warn">No free slots on this date (clinic is closed on weekends).</div>}
      {slots && slots.length > 0 && (
        <div>
          <p className="label">Available time slots</p>
          <div className="slots">
            {slots.map((s) => (
              <button type="button" key={s} className={`slot ${time === s ? 'active' : ''}`} onClick={() => setTime(s)}>{s}</button>
            ))}
          </div>
        </div>
      )}
      <label>What brings you in? <span className="optional">(optional)</span><textarea rows={3} maxLength={500} placeholder="Share a little about what you'd like help with..." value={reason} onChange={(e) => setReason(e.target.value)} /></label>
      <button className="btn auth-submit" disabled={busy}>{busy ? 'Booking...' : 'Confirm appointment'} <span aria-hidden="true">→</span></button>
      <p className="booking-footnote">You can manage or reschedule your booking from My Appointments.</p>
    </form>
  );
}

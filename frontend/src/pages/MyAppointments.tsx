import { useEffect, useState } from 'react';
import { api } from '../api';
import type { Appointment } from '../types';

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export default function MyAppointments() {
  const [items, setItems] = useState<Appointment[]>([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Appointment | null>(null);
  const [date, setDate] = useState('');
  const [slots, setSlots] = useState<string[] | null>(null);
  const [time, setTime] = useState('');
  const [reason, setReason] = useState('');

  const load = () => api.appointments().then(setItems).catch((e) => setError(e.message)).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  async function cancel(a: Appointment) {
    if (!confirm(`Cancel your appointment with ${a.doctorName} on ${a.date} at ${a.time}?`)) return;
    setError(''); setNotice('');
    try { await api.cancel(a.id); setNotice('Appointment cancelled.'); load(); }   // REST DELETE
    catch (e) { setError((e as Error).message); }
  }

  function startEdit(a: Appointment) {
    setEditing(a); setDate(a.date); setTime(a.time); setReason(a.reason || ''); setError(''); setNotice('');
  }

  useEffect(() => {
    if (!editing || !date) return;
    setSlots(null);
    api.checkAvailability(editing.doctorId, date).then((r) => setSlots(r.slots)).catch((e) => { setSlots([]); setError(e.message); }); // SOAP
  }, [editing, date]);

  // The appointment's own slot is "taken" by itself, so add it back to the choices
  const choices = slots && editing && date === editing.date && !slots.includes(editing.time)
    ? [...slots, editing.time].sort() : slots;

  async function saveEdit() {
    if (!editing) return;
    setError('');
    try {
      await api.reschedule(editing.id, { date, time, reason });   // REST PUT
      setEditing(null); setNotice('Appointment rescheduled.'); load();
    } catch (e) { setError((e as Error).message); }
  }

  const badge = (s: string) => <span className={`status ${s.toLowerCase()}`}>{s}</span>;

  return (
    <>
      <div className="section-heading appointments-heading">
        <div>
          <span className="eyebrow">YOUR CARE, ALL IN ONE PLACE</span>
          <h1>My appointments</h1>
          <p className="muted">View, manage, or reschedule your upcoming visits.</p>
        </div>
        <span className="doctor-count">{items.filter((a) => a.status === 'BOOKED').length} upcoming</span>
      </div>
      {notice && <div className="alert ok">{notice}</div>}
      {error && <div className="alert error">{error}</div>}
      {loading ? <div className="empty-state"><span className="loading-mark" /><p className="muted">Loading your appointments…</p></div> : items.length === 0 ? <div className="empty-state card"><span className="empty-icon">♡</span><h3>No appointments yet</h3><p className="muted">When you book a visit, you’ll find all the details here.</p></div> : (
        <div className="card table-wrap">
          <table>
            <thead><tr><th>Doctor</th><th>Date</th><th>Time</th><th>Room</th><th>Reason</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {items.map((a) => (
                <tr key={a.id}>
                  <td>{a.doctorName}<br /><small className="muted">{a.specialty}</small></td>
                  <td>{a.date}</td><td>{a.time}</td><td>{a.room}</td><td>{a.reason || '-'}</td><td>{badge(a.status)}</td>
                  <td className="actions">
                    {a.status === 'BOOKED' && (<>
                      <button className="btn small" onClick={() => startEdit(a)}>Reschedule</button>
                      <button className="btn small danger" onClick={() => cancel(a)}>Cancel</button>
                    </>)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <div className="modal-bg" onClick={() => setEditing(null)}>
          <div className="card modal form" onClick={(e) => e.stopPropagation()}>
            <h3>Reschedule with {editing.doctorName}</h3>
            <label>New date<input type="date" min={today()} value={date} onChange={(e) => { setDate(e.target.value); setTime(''); }} /></label>
            {choices === null && <p className="muted">Checking availability (SOAP)...</p>}
            {choices && choices.length === 0 && <div className="alert warn">No free slots on this date (clinic is closed on weekends).</div>}
            <div className="slots">
              {choices?.map((s) => <button type="button" key={s} className={`slot ${time === s ? 'active' : ''}`} onClick={() => setTime(s)}>{s}</button>)}
            </div>
            <label>Reason<textarea rows={2} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} /></label>
            <div className="row">
              <button className="btn" disabled={!time} onClick={saveEdit}>Save changes</button>
              <button className="btn ghost" onClick={() => setEditing(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

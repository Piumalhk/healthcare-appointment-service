import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import type { Doctor } from '../types';

export default function Doctors() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [specialties, setSpecialties] = useState<string[]>([]);
  const [specialty, setSpecialty] = useState('');
  const [q, setQ] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => { api.specialties().then(setSpecialties).catch((e) => setError(e.message)); }, []);
  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => {
      api.doctors(specialty, q).then(setDoctors).catch((e) => setError(e.message)).finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(t);
  }, [specialty, q]);

  return (
    <>
      <section className="directory-hero">
        <div className="hero-copy">
          <span className="eyebrow"><span className="eyebrow-dot" /> YOUR HEALTH, IN GOOD HANDS</span>
          <h1>Care that fits<br />your <em>life.</em></h1>
          <p>Find trusted specialists, explore available appointments, and take the next step toward feeling your best.</p>
          <div className="hero-promises">
            <span><span className="promise-check">✓</span> Vetted specialists</span>
            <span><span className="promise-check">✓</span> Easy online booking</span>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="hero-orbit orbit-one" />
          <div className="hero-orbit orbit-two" />
          <div className="hero-cross">+</div>
          <div className="hero-note"><span className="note-icon">✳</span><span><strong>Here for you</strong><small>Every step of the way</small></span></div>
        </div>
      </section>

      <section className="directory-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">PERSONALISED CARE</span>
            <h2>Meet our specialists</h2>
            <p className="muted">The right care starts with the right doctor.</p>
          </div>
          <span className="doctor-count">{loading ? 'Finding your care team…' : `${doctors.length} ${doctors.length === 1 ? 'specialist' : 'specialists'}`}</span>
        </div>
        <div className="toolbar directory-toolbar">
          <label className="search-field">
            <span aria-hidden="true">⌕</span>
            <input aria-label="Search doctors by name" placeholder="Search doctors by name..." value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
          <label className="specialty-select">
            <span className="filter-label">SPECIALTY</span>
            <select aria-label="Filter doctors by specialty" value={specialty} onChange={(e) => setSpecialty(e.target.value)}>
              <option value="">All specialties</option>
              {specialties.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
        </div>
        {error && <div className="alert error">{error}</div>}
        {loading ? <div className="empty-state"><span className="loading-mark" /><p className="muted">Finding the right specialists for you…</p></div> : doctors.length === 0 ? <div className="empty-state"><span className="empty-icon">⌕</span><h3>No specialists found</h3><p className="muted">Try another name or specialty to see more doctors.</p></div> : (
          <div className="grid">
            {doctors.map((d) => (
              <article className="card doctor-card" key={d.id}>
                <div className="doctor-topline">
                  <div className="avatar">{d.fullName.split(' ').slice(-1)[0][0]}</div>
                  <span className="availability"><i /> Available for booking</span>
                </div>
                <h3>{d.fullName}</h3>
                <span className="badge">{d.specialty}</span>
                <p className="doctor-bio">{d.bio}</p>
                <div className="doctor-meta">
                  <span><small>LOCATION</small><strong>{d.room}</strong></span>
                  <span><small>CONSULTATION</small><strong>LKR {d.fee.toLocaleString()}</strong></span>
                </div>
                <Link className="btn doctor-cta" to={`/book/${d.id}`}>Book an appointment <span aria-hidden="true">→</span></Link>
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  );
}

import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';

export default function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ fullName: '', email: '', phone: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (f.fullName.trim().length < 2) return setError('Please enter your full name');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) return setError('Please enter a valid email');
    if (f.phone.trim() && !/^\+?[0-9 ()-]{7,20}$/.test(f.phone.trim())) return setError('Please enter a valid phone number');
    if (f.password.length < 6) return setError('Password must be at least 6 characters');
    setBusy(true);
    try { await register(f); nav('/doctors'); }
    catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }

  return (
    <form className="card form narrow" onSubmit={submit}>
      <div className="auth-heading">
        <span className="auth-icon">+</span>
        <span className="eyebrow">START YOUR CARE JOURNEY</span>
        <h1>A healthier you<br />starts here.</h1>
        <p className="muted">Create an account to find a specialist and book care with confidence.</p>
      </div>
      {error && <div className="alert error">{error}</div>}
      <label>Full name<input autoComplete="name" maxLength={100} placeholder="Your full name" value={f.fullName} onChange={set('fullName')} /></label>
      <label>Email address<input type="email" autoComplete="email" maxLength={150} placeholder="you@example.com" value={f.email} onChange={set('email')} /></label>
      <label>Phone number <span className="optional">(optional)</span><input type="tel" autoComplete="tel" maxLength={20} placeholder="+94 77 123 4567" value={f.phone} onChange={set('phone')} /></label>
      <label>Password<input type="password" autoComplete="new-password" maxLength={72} placeholder="At least 6 characters" value={f.password} onChange={set('password')} /></label>
      <button className="btn auth-submit" disabled={busy}>{busy ? 'Creating your account...' : 'Create account'} <span aria-hidden="true">→</span></button>
      <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
      <p className="auth-footnote"><span aria-hidden="true">♡</span> Your health information is kept private and secure.</p>
    </form>
  );
}

import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (!email || !password) return setError('Please enter your email and password');
    setBusy(true);
    try { await login(email, password); nav('/doctors'); }
    catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }

  return (
    <form className="card form narrow" onSubmit={submit}>
      <div className="auth-heading">
        <span className="auth-icon">+</span>
        <span className="eyebrow">WELCOME BACK</span>
        <h1>Good to see you.</h1>
        <p className="muted">Sign in to manage your care and appointments.</p>
      </div>
      {error && <div className="alert error">{error}</div>}
      <label>Email address<input type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label>Password<input type="password" autoComplete="current-password" placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
      <button className="btn auth-submit" disabled={busy}>{busy ? 'Signing in...' : 'Sign in'} <span aria-hidden="true">→</span></button>
      <p className="auth-switch">New to MediBook? <Link to="/register">Create an account</Link></p>
      <p className="auth-footnote"><span aria-hidden="true">♡</span> Your health information is kept private and secure.</p>
    </form>
  );
}

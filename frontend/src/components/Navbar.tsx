import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';

export default function Navbar() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  return (
    <header className="navbar">
      <div className="nav-inner">
        <NavLink to={user ? '/doctors' : '/login'} className="brand" aria-label="MediBook home">
          <span className="brand-mark" aria-hidden="true">+</span>
          <span>MediBook<small>CARE, MADE SIMPLE</small></span>
        </NavLink>
        <nav>
          {user && <NavLink to="/doctors">Doctors</NavLink>}
          {user && <NavLink to="/appointments">My Appointments</NavLink>}        </nav>
        <div className="nav-user">
          {user ? (
            <>
              <span className="nav-greeting">Hello, {user.fullName.split(' ')[0]}</span>
              <button className="btn small ghost" onClick={() => { logout(); nav('/login'); }}>Logout</button>
            </>
          ) : (
            <>
              <NavLink className="nav-login" to="/login">Log in</NavLink>
              <NavLink className="btn small" to="/register">Create account</NavLink>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

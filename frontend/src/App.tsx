import { Navigate, Route, Routes } from 'react-router-dom';
import type { ReactElement } from 'react';
import Navbar from './components/Navbar';
import { useAuth } from './auth';
import Login from './pages/Login';
import Register from './pages/Register';
import Doctors from './pages/Doctors';
import Book from './pages/Book';
import MyAppointments from './pages/MyAppointments';

function Protected({ children }: { children: ReactElement }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="center muted">Loading...</p>;
  return user ? children : <Navigate to="/login" replace />;
}

export default function App() {
  const { user } = useAuth();
  return (
    <>
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/" element={<Navigate to={user ? '/doctors' : '/login'} replace />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/doctors" element={<Protected><Doctors /></Protected>} />
          <Route path="/book/:doctorId" element={<Protected><Book /></Protected>} />
          <Route path="/appointments" element={<Protected><MyAppointments /></Protected>} />          <Route path="*" element={<p className="center">Page not found</p>} />
        </Routes>
      </main>
      <footer className="site-footer">
        <div className="footer-inner">
          <span className="footer-brand"><span className="brand-mark">+</span> MediBook</span>
          <span>Thoughtful care, made easier.</span>
          <span className="footer-copyright">© MediBook · Your health comes first</span>
        </div>
      </footer>
    </>
  );
}

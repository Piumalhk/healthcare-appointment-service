import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import doctorRoutes from './routes/doctors.js';
import appointmentRoutes from './routes/appointments.js';
import discoveryRoutes from './routes/discovery.js';
import { mountSoap } from './soap/service.js';
import { pool } from './db.js';

const app = express();
const PORT = Number(process.env.PORT || 4000);

// Localhost only: only the local React app may call this API
app.use(cors({ origin: ['http://localhost:5173', 'http://127.0.0.1:5173'] }));

// SOAP must be mounted BEFORE any body parser (it reads the raw XML itself)
mountSoap(app);

// REST (JSON) API
app.use('/api', express.json({ limit: '10kb' }));
app.use('/api', discoveryRoutes);   // GET /api -> service directory
app.use('/api/auth', authRoutes);
app.use('/api', doctorRoutes);
app.use('/api/appointments', appointmentRoutes);

app.get('/api/health', async (_req, res) => {
  try { await pool.query('SELECT 1'); res.json({ status: 'ok', database: 'connected' }); }
  catch (e) { res.status(500).json({ status: 'error', database: e.message }); }
});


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

app.use('/api', (_req, res) => res.status(404).json({ error: 'Route not found' }));
// Central error handler: every error ends here as a JSON response, so one bad
// request (or a database outage) never stops the server.
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Request body is not valid JSON' });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Request body is too large' });
  console.error(err);
  res.status(500).json({ error: 'Unexpected server error' });
});

// Bind to 127.0.0.1 so the service is unreachable from other machines
app.listen(PORT, '127.0.0.1', () => {
  console.log(`REST API : http://localhost:${PORT}/api`);
  console.log(`SOAP     : http://localhost:${PORT}/soap/appointments  (WSDL: ?wsdl)`);
});

import { Router } from 'express';

// SERVICE DISCOVERY: GET /api returns a machine-readable directory of every
// service this backend offers, so a client can find the REST endpoints and the
// SOAP service's WSDL without reading the source code.
const router = Router();

const rest = (method, path, description, auth = false) => ({ method, path, description, auth });

router.get('/', (req, res) => {
  const base = `${req.protocol}://${req.get('host')}`;
  res.json({
    name: 'MediBook Healthcare Appointment Service',
    services: [
      {
        type: 'REST',
        format: 'application/json',
        baseUrl: `${base}/api`,
        authentication: 'JWT bearer token from /api/auth/login or /api/auth/register',
        endpoints: [
          rest('GET', '/api', 'This service directory'),
          rest('GET', '/api/health', 'Service and database status'),
          rest('POST', '/api/auth/register', 'Create a patient account'),
          rest('POST', '/api/auth/login', 'Log in and receive a JWT'),
          rest('GET', '/api/auth/me', 'Current patient', true),
          rest('GET', '/api/doctors?specialty=&q=', 'List or search doctors'),
          rest('GET', '/api/doctors/{id}', 'One doctor'),
          rest('GET', '/api/specialties', 'List of specialties'),
          rest('GET', '/api/appointments', 'My appointments', true),
          rest('POST', '/api/appointments', 'Book an appointment', true),
          rest('PUT', '/api/appointments/{id}', 'Reschedule an appointment', true),
          rest('DELETE', '/api/appointments/{id}', 'Cancel an appointment', true),
        ],
      },
      {
        type: 'SOAP',
        format: 'text/xml (SOAP 1.1, document/literal)',
        endpoint: `${base}/soap/appointments`,
        wsdl: `${base}/soap/appointments?wsdl`,
        operations: [
          { name: 'CheckAvailability', input: ['doctorId', 'date'], output: ['doctorName', 'date', 'availableSlot*'] },
          { name: 'GetDoctorInfo', input: ['doctorId'], output: ['id', 'fullName', 'specialty', 'room', 'fee'] },
        ],
      },
    ],
  });
});

export default router;

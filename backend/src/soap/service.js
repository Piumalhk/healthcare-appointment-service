import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import soap from 'soap';
import { query } from '../db.js';
import { getAvailableSlots, isValidDate, isPastDate } from '../slots.js';

const wsdl = fs.readFileSync(
  path.join(path.dirname(fileURLToPath(import.meta.url)), 'appointments.wsdl'),
  'utf8'
);

// SOAP 1.1 faults are sent with HTTP status 500
const fault = (msg) => ({ Fault: { faultcode: 'soap:Client', faultstring: msg, statusCode: 500 } });

// doctorId from the SOAP request, or a soap:Fault if it is not a positive integer
function doctorIdOf(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) throw fault('doctorId must be a positive integer');
  return id;
}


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

// Service implementation: ServiceName -> PortName -> Operation
const service = {
  AppointmentService: {
    AppointmentPort: {
      // SOAP operation 1: which 30-minute slots are free for a doctor on a date?
      async CheckAvailability({ doctorId, date }) {
        const id = doctorIdOf(doctorId);
        if (!isValidDate(date)) throw fault('Date must be a real date in YYYY-MM-DD format');
        if (isPastDate(date)) throw fault('Date is in the past');
        const doc = await query('SELECT full_name FROM doctors WHERE id=$1', [id]);
        if (!doc.rows[0]) throw fault('Doctor not found');
        const slots = await getAvailableSlots(id, date);
        return { doctorName: doc.rows[0].full_name, date, availableSlot: slots };
      },
      // SOAP operation 2: basic doctor information
      async GetDoctorInfo({ doctorId }) {
        const { rows } = await query(
          'SELECT id, full_name, specialty, hospital_room, consultation_fee FROM doctors WHERE id=$1',
          [doctorIdOf(doctorId)]
        );
        if (!rows[0]) throw fault('Doctor not found');
        const d = rows[0];
        return { id: d.id, fullName: d.full_name, specialty: d.specialty, room: d.hospital_room, fee: `LKR ${d.consultation_fee}` };
      },
    },
  },
};

export function mountSoap(app) {
  // WSDL is served automatically at http://localhost:4000/soap/appointments?wsdl
  soap.listen(app, '/soap/appointments', service, wsdl);
}

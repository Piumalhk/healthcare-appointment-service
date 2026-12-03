// SOAP CLIENT used by the REST API (service-to-service integration).
// Before booking or rescheduling, the REST service asks the SOAP scheduling
// service whether the slot is free. The client is generated at runtime from the
// WSDL, so its methods (CheckAvailabilityAsync, ...) come from the service description.
import soap from 'soap';

const PORT = Number(process.env.PORT || 4000);
const ENDPOINT = `http://127.0.0.1:${PORT}/soap/appointments`;

let clientPromise = null;
function getClient() {
  if (!clientPromise) {
    clientPromise = soap.createClientAsync(`${ENDPOINT}?wsdl`, { endpoint: ENDPOINT }).catch((err) => {
      clientPromise = null; // retry on the next call
      throw err;
    });
  }
  return clientPromise;
}

// Raised when the SOAP service answers with a soap:Fault (e.g. "Doctor not found")
export class SoapFault extends Error {}

// Calls the SOAP operation CheckAvailability and returns the free slots as an array
export async function checkAvailability(doctorId, date) {
  const client = await getClient();
  try {
    const [result] = await client.CheckAvailabilityAsync({ doctorId, date });
    const slots = result?.availableSlot ?? [];
    return Array.isArray(slots) ? slots : [slots]; // one slot comes back as a single string
  } catch (err) {
    const fault = err.root?.Envelope?.Body?.Fault;
    if (fault) throw new SoapFault(fault.faultstring);
    throw err;
  }
}

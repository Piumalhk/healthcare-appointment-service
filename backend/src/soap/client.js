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


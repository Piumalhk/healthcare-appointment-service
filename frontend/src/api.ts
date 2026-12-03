import type { Appointment, AvailabilityResult, Doctor, DoctorInfoResult, User } from './types';

const NS = 'http://localhost/healthcare/appointments';

export const tokenStore = {
  get: () => localStorage.getItem('token'),
  set: (t: string) => localStorage.setItem('token', t),
  clear: () => localStorage.removeItem('token'),
};

/* ---------------------------------------------------------------
   REST client: HTTP methods (GET / POST / PUT / DELETE) + JSON
---------------------------------------------------------------- */
async function rest<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`/api${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();

  let data: any = {};
  try { data = text ? JSON.parse(text) : {}; }
  catch { throw new Error(res.ok ? 'The server sent an invalid response' : `Server unavailable (${res.status}). Is the backend running?`); }
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data as T;
}

/* ---------------------------------------------------------------
   SOAP client: builds an XML envelope, POSTs it, parses the XML reply
---------------------------------------------------------------- */
async function soap(operation: string, innerXml: string): Promise<Document> {
  const envelope =
`<?xml version="1.0" encoding="utf-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/" xmlns:tns="${NS}">
  <soap:Body>
    <tns:${operation}Request>
${innerXml}
    </tns:${operation}Request>
  </soap:Body>
</soap:Envelope>`;
  const headers = { 'Content-Type': 'text/xml; charset=utf-8', SOAPAction: `"${NS}/${operation}"` };

  const res = await fetch('/soap/appointments', { method: 'POST', headers, body: envelope });
  const text = await res.text();

  const doc = new DOMParser().parseFromString(text, 'text/xml');
  const fault = doc.getElementsByTagNameNS('*', 'faultstring')[0] || doc.getElementsByTagNameNS('*', 'Text')[0];
  if (fault) throw new Error(fault.textContent || 'SOAP fault');
  if (!res.ok) throw new Error(`SOAP request failed (${res.status})`);
  return doc;
}

const xmlText = (doc: Document, tag: string) => doc.getElementsByTagNameNS('*', tag)[0]?.textContent ?? '';
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');


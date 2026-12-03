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


// Small helpers shared by the REST routes

// Express 4 does not catch errors thrown inside async handlers: an unhandled
// rejection would stop the whole server. This wrapper forwards them to the
// error handler in server.js, which answers with a JSON error instead.
export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Positive integer id from a URL parameter, or null if invalid ("abc", "-1", "1.5")
export const parseId = (value) => {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
};

// Trimmed string, or '' when the value is missing or not a string
export const text = (value) => (typeof value === 'string' ? value.trim() : '');

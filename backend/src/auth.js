import jwt from 'jsonwebtoken';

const secret = () => process.env.JWT_SECRET || 'dev_secret';

export const signToken = (user) =>
  jwt.sign({ id: user.id, email: user.email }, secret(), { expiresIn: '8h' });

// Express middleware: requires "Authorization: Bearer <token>"
export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Authentication required' });
  try {
    req.user = jwt.verify(token, secret());
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

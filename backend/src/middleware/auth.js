const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { loadDb } = require('../db');

const isProduction = process.env.NODE_ENV === 'production';
if (isProduction && (!process.env.JWT_SECRET || process.env.JWT_SECRET.trim().length < 32)) {
  throw new Error(
    '[SECURITY] JWT_SECRET environment variable must be set (min 32 chars) in production.'
  );
}

const JWT_SECRET = process.env.JWT_SECRET
  ? process.env.JWT_SECRET.trim()
  : crypto.randomBytes(48).toString('hex');

if (!process.env.JWT_SECRET && !isProduction) {
  console.warn('[DEV] JWT_SECRET not set; using random ephemeral secret for this local process.');
}

function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

function signToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const db = loadDb();
    const currentUser = db.users.find((u) => u.id === payload.id);
    if (!currentUser) {
      return res.status(401).json({ error: 'Account no longer exists' });
    }
    if (currentUser.status === 'inactive') {
      return res.status(403).json({ error: 'Account is inactive. Contact gym administration.' });
    }
    req.user = {
      id: currentUser.id,
      email: currentUser.email,
      role: currentUser.role,
      name: currentUser.name,
    };
    return next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired session token' });
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  return next();
}

module.exports = {
  signToken,
  verifyToken,
  authenticate,
  requireAdmin,
};

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from './db.js';

const COOKIE_NAME = 'odroots_token';

function getSecret() {
  return process.env.JWT_SECRET || 'odroots-dev-secret-change-me';
}

export async function hashPassword(plain) {
  return bcrypt.hash(plain, 10);
}

export async function comparePassword(plain, hash) {
  return bcrypt.compare(plain, hash);
}

export function signAuthToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
    },
    getSecret(),
    { expiresIn: '7d' }
  );
}

export function setAuthCookie(res, token) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

export function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, { path: '/' });
}

export function mapUserRow(row) {
  if (!row) return null;
  return {
    id: row.Id,
    fullName: row.FullName,
    email: row.Email,
    phone: row.Phone,
    role: row.Role,
    defaultCity: row.DefaultCity,
    defaultPincode: row.DefaultPincode,
    defaultAddress: row.DefaultAddress || '',
    jarBalance: row.JarBalance ?? 0,
    createdAt: row.CreatedAt,
  };
}

export async function attachUser(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    const token = req.cookies?.[COOKIE_NAME] || bearer;

    if (!token) {
      req.user = null;
      return next();
    }

    const payload = jwt.verify(token, getSecret());
    const result = await query(
      `SELECT Id, FullName, Email, Phone, Role, DefaultCity, DefaultPincode, DefaultAddress, JarBalance, CreatedAt
       FROM dbo.Users WHERE Id = @Id`,
      { Id: Number(payload.sub) }
    );
    req.user = mapUserRow(result.recordset[0]);
    return next();
  } catch {
    req.user = null;
    return next();
  }
}

export function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Please log in to continue.' });
  }
  return next();
}

export function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Please log in as admin.' });
  }
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin privileges required.' });
  }
  return next();
}

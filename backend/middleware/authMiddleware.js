import jwt from 'jsonwebtoken';
import { env } from 'node:process';
import User from '../models/User.js';
import { hasRolePermission } from '../config/rbacConfig.js';

export const AUTH_COOKIE_NAME = 'pulseworks_token';

export function parseCookies(cookieHeader = '') {
  const cookies = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return cookies;

  for (const part of cookieHeader.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    const rawVal = part.slice(eqIdx + 1).trim();
    if (!key) continue;
    try {
      cookies[key] = decodeURIComponent(rawVal);
    } catch {
      cookies[key] = rawVal;
    }
  }
  return cookies;
}

export function extractTokenFromHeaders(headers = {}) {
  const authHeader = headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }

  const cookies = parseCookies(headers.cookie || '');
  return cookies[AUTH_COOKIE_NAME] || '';
}

export async function verifyJwtAndLoadUser(token) {
  if (!token) {
    const err = new Error('Not authorized: missing token.');
    err.statusCode = 401;
    throw err;
  }

  const secret = env.JWT_SECRET || 'pulseworks-dev-secret-change-in-production';
  let decoded;
  try {
    decoded = jwt.verify(token, secret);
  } catch {
    const err = new Error('Not authorized: invalid or expired token.');
    err.statusCode = 401;
    throw err;
  }

  const user = await User.findById(decoded.id);
  if (!user) {
    const err = new Error('Not authorized: account not found.');
    err.statusCode = 401;
    throw err;
  }

  if (user.isActive === false) {
    const err = new Error('Account is deactivated. Contact an administrator.');
    err.statusCode = 403;
    throw err;
  }

  return user;
}

export async function protect(req, res, next) {
  const token = extractTokenFromHeaders(req.headers);
  if (!token) {
    res.status(401);
    return next(new Error('Not authorized: missing token.'));
  }

  try {
    req.user = await verifyJwtAndLoadUser(token);
    return next();
  } catch (err) {
    res.status(err.statusCode || 401);
    return next(err);
  }
}

/**
 * Role-based authorization middleware.
 * Must be used after `protect`.
 */
export function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      res.status(401);
      return next(new Error('Not authorized: authentication required.'));
    }

    if (allowedRoles.length > 0 && !allowedRoles.includes(req.user.role)) {
      res.status(403);
      return next(new Error('Forbidden: insufficient permissions.'));
    }

    return next();
  };
}

/**
 * Permission-based RBAC middleware.
 * Must be used after `protect`.
 */
export function requirePermission(permission) {
  return (req, res, next) => {
    if (!req.user) {
      res.status(401);
      return next(new Error('Not authorized: authentication required.'));
    }

    if (!hasRolePermission(req.user.role, permission)) {
      res.status(403);
      return next(new Error(`Forbidden: missing "${permission}" permission.`));
    }

    return next();
  };
}

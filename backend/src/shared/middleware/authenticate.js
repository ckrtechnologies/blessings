import jwt from 'jsonwebtoken';
import { authConfig } from '../../config/secrets.js';
import { Unauthorized } from '../errors/index.js';

export function authenticate(req, _res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return next(new Unauthorized('UNAUTHORIZED', 'Missing or invalid authorization header'));
  }

  const token = header.slice(7).trim();
  if (!token) {
    return next(new Unauthorized('UNAUTHORIZED', 'Missing access token'));
  }

  try {
    const payload = jwt.verify(token, authConfig.jwtSecret);
    req.user = {
      id: payload.sub,
      role: payload.role,
      adminAccess: payload.adminAccess || null,
      mobile: payload.mobile,
      name: payload.name,
    };
    return next();
  } catch {
    return next(new Unauthorized('TOKEN_EXPIRED', 'Invalid or expired access token'));
  }
}

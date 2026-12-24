import { Forbidden, Unauthorized } from '../errors/index.js';

/**
 * Role-based authorization middleware per AUTH-MATRIX.md.
 * @param {...string} allowedRoles
 */
export function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new Unauthorized());
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new Forbidden());
    }
    return next();
  };
}

import { NotFound } from '../errors/index.js';

export function notFound(_req, _res, next) {
  next(new NotFound('NOT_FOUND', 'Endpoint not found'));
}

import crypto from 'node:crypto';

export function requestId(req, res, next) {
  const id = req.headers['x-request-id'] || crypto.randomUUID();
  req.id = String(id);
  res.setHeader('x-request-id', req.id);
  next();
}

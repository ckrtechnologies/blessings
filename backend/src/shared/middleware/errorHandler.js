import { AppError } from '../errors/index.js';

export function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    const errorBody = { code: err.code, message: err.message };
    if (err.details) {
      errorBody.details = err.details;
    }
    return res.status(err.status).json({ success: false, error: errorBody });
  }

  if (err?.code === '23505') {
    return res.status(409).json({
      success: false,
      error: { code: 'DUPLICATE_ENTRY', message: 'Record already exists' },
    });
  }

  req.log?.error?.({ err, requestId: req.id }, 'Unhandled API error');
  return res.status(500).json({
    success: false,
    error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' },
  });
}

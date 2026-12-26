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

  if (err?.code === '23503') {
    return res.status(409).json({
      success: false,
      error: {
        code: 'REFERENCE_IN_USE',
        message: 'Cannot modify or remove this record because it is linked to existing records (e.g. attendance or payments).',
      },
    });
  }

  if (err?.code === '23P01') {
    return res.status(409).json({
      success: false,
      error: {
        code: 'SLOT_CLASH',
        message: 'Cannot schedule: This teacher or student already has an overlapping session at that time.',
      },
    });
  }

  req.log?.error?.({ err, requestId: req.id }, 'Unhandled API error');
  return res.status(500).json({
    success: false,
    error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' },
  });
}

export class AppError extends Error {
  /**
   * @param {number} status
   * @param {string} code
   * @param {string} message
   * @param {any} [details]
   */
  constructor(status, code, message, details) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export class BadRequest extends AppError {
  constructor(code = 'BAD_REQUEST', message = 'Invalid request', details) {
    super(400, code, message, details);
  }
}

export class Unauthorized extends AppError {
  constructor(code = 'UNAUTHORIZED', message = 'Authentication required') {
    super(401, code, message);
  }
}

export class Forbidden extends AppError {
  constructor(code = 'FORBIDDEN', message = 'You do not have permission to perform this action') {
    super(403, code, message);
  }
}

export class NotFound extends AppError {
  constructor(code = 'NOT_FOUND', message = 'Resource not found') {
    super(404, code, message);
  }
}

export class Conflict extends AppError {
  constructor(code = 'CONFLICT', message = 'Resource conflict') {
    super(409, code, message);
  }
}

export class Unprocessable extends AppError {
  constructor(code = 'VALIDATION_ERROR', message = 'Validation failed', details) {
    super(422, code, message, details);
  }
}

export class TooMany extends AppError {
  constructor(code = 'RATE_LIMITED', message = 'Too many requests') {
    super(429, code, message);
  }
}

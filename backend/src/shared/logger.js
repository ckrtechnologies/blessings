import pino from 'pino';
import morgan from 'morgan';
import { appConfig } from '../config/secrets.js';

export const logger = pino({
  level: appConfig.nodeEnv === 'test' ? 'silent' : appConfig.logLevel,
  redact: {
    paths: [
      'req.headers.authorization',
      'req.body.password',
      'req.body.currentPassword',
      'req.body.newPassword',
      'req.body.otp',
      '*.token',
      '*.refreshToken',
      '*.cardNumber',
      '*.vpa',
      '*.pan',
      '*.aadhaar',
    ],
    censor: '[REDACTED]',
  },
});

morgan.token('user', (req) => (req.user ? `${req.user.role}:${req.user.id}` : 'anon'));
morgan.token('req-id', (req) => req.id || '-');

export const httpLogger = morgan('[:date[iso]] :req-id :user :method :url :status :response-time ms - :remote-addr', {
  stream: {
    write: (message) => logger.info(message.trim()),
  },
  skip: () => appConfig.nodeEnv === 'test',
});

export function attachRequestLogger(req, _res, next) {
  req.log = logger;
  next();
}

export default logger;

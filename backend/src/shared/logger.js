import pino from 'pino';
import pinoHttp from 'pino-http';
import { appConfig } from '../config/secrets.js';

export const logger = pino({
  level: appConfig.nodeEnv === 'test' ? 'silent' : appConfig.logLevel,
  redact: {
    paths: [
      'req.headers.authorization',
      'body.password',
      'body.currentPassword',
      'body.newPassword',
      'body.otp',
      'body.token',
      'body.refreshToken',
    ],
    censor: '[REDACTED]',
  },
});

export const httpLogger = pinoHttp({
  logger,
  customProps: (req) => ({ requestId: req.id }),
});

export default logger;

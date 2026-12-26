import rateLimit from 'express-rate-limit';
import { appConfig } from '../../config/secrets.js';

export const globalLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: appConfig.nodeEnv === 'production' ? 300 : 2000,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    success: false,
    error: { code: 'RATE_LIMITED', message: 'Too many requests, try again shortly.' },
  },
});

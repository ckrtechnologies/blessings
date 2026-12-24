import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import hpp from 'hpp';
import swaggerUi from 'swagger-ui-express';
import { appConfig } from './config/secrets.js';
import { httpLogger } from './shared/logger.js';
import { requestId } from './shared/middleware/requestId.js';
import { globalLimiter } from './shared/middleware/rateLimit.js';
import { notFound } from './shared/middleware/notFound.js';
import { errorHandler } from './shared/middleware/errorHandler.js';
import { buildOpenApiSpec } from './shared/docs/openapi.js';

import './domains/health/docs.js';
import './domains/auth/docs.js';
import './domains/users/docs.js';
import './domains/settings/docs.js';

import healthRouter from './domains/health/routes.js';
import defaultAuthRouter from './domains/auth/routes.js';
import defaultUsersRouter from './domains/users/routes.js';
import defaultSettingsRouter from './domains/settings/routes.js';

/**
 * Build the Express 5 app per ckr-backend-node lifecycle.
 * @param {{ authRouter?: import('express').Router, usersRouter?: import('express').Router, settingsRouter?: import('express').Router }} [deps]
 */
export function buildApp(deps = {}) {
  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: appConfig.corsOrigins, credentials: false }));
  app.use(requestId, httpLogger);

  app.use(express.json({ limit: '1mb' }));
  app.use(hpp());
  app.use(globalLimiter);

  const openApiSpec = buildOpenApiSpec();
  app.get('/api/openapi.json', (_req, res) => res.json(openApiSpec));
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

  app.use('/api/health', healthRouter);
  app.use('/api/v1/health', healthRouter);
  app.use('/api/v1/auth', deps.authRouter || defaultAuthRouter);
  app.use('/api/v1/users', deps.usersRouter || defaultUsersRouter);
  app.use('/api/v1', deps.settingsRouter || defaultSettingsRouter);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

export default buildApp();

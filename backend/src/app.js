import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import hpp from 'hpp';
import swaggerUi from 'swagger-ui-express';
import { appConfig, storageConfig } from './config/secrets.js';
import { attachRequestLogger, httpLogger } from './shared/logger.js';
import { requestId } from './shared/middleware/requestId.js';
import { globalLimiter } from './shared/middleware/rateLimit.js';
import { docsAuth } from './shared/middleware/docsAuth.js';
import { notFound } from './shared/middleware/notFound.js';
import { errorHandler } from './shared/middleware/errorHandler.js';
import { buildOpenApiSpec } from './shared/docs/openapi.js';

import healthRouter from './domains/health/routes.js';
import defaultAuthRouter from './domains/auth/routes.js';
import defaultUsersRouter from './domains/users/routes.js';
import defaultSettingsRouter from './domains/settings/routes.js';
import defaultEnquiriesRouter from './domains/enquiries/routes.js';
import defaultAppointmentsRouter from './domains/appointments/routes.js';
import defaultIntakeRouter from './domains/intake/routes.js';
import defaultStudentsRouter from './domains/students/routes.js';
import defaultTimetableRouter from './domains/timetable/routes.js';
import defaultAttendanceRouter from './domains/attendance/routes.js';
import defaultStaffRouter from './domains/staff/routes.js';
import defaultFeesRouter from './domains/fees/routes.js';
import defaultPaymentsRouter from './domains/payments/routes.js';
import defaultWebhooksRouter from './domains/webhooks/routes.js';
import defaultQrRouter from './domains/qr/routes.js';
import defaultReceiptsRouter from './domains/receipts/routes.js';
import defaultLearnRouter from './domains/learn/routes.js';
import defaultReportsRouter from './domains/reports/routes.js';
import defaultMessagesRouter from './domains/messages/routes.js';

/**
 * Build the Express 5 app per ckr-backend-node lifecycle.
 */
export function buildApp(deps = {}) {
  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: appConfig.corsOrigins, credentials: false }));
  app.use(requestId, attachRequestLogger, httpLogger);

  // Raw-body webhook routes MUST be mounted before express.json()
  app.use('/api/v1/webhooks', deps.webhooksRouter || defaultWebhooksRouter);

  app.use(express.json({ limit: '15mb' }));
  app.use(hpp());
  app.use(globalLimiter);

  // Public CDN directory (configured via CDN_PUBLIC_DIR, e.g. ../uploads)
  const cdnDir = path.resolve(process.cwd(), storageConfig.publicDir);
  try {
    fs.mkdirSync(cdnDir, { recursive: true });
  } catch {
    // ignore if read-only in test environment
  }
  app.use(
    '/cdn',
    (_req, res, next) => {
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      next();
    },
    express.static(cdnDir)
  );

  const openApiSpec = buildOpenApiSpec();
  app.get('/api/docs/openapi.json', docsAuth, (_req, res) => res.json(openApiSpec));
  app.use(
    '/api/docs',
    docsAuth,
    swaggerUi.serve,
    swaggerUi.setup(openApiSpec, { swaggerOptions: { persistAuthorization: true } })
  );

  app.use('/api/health', healthRouter);
  app.use('/api/v1/health', healthRouter);
  app.use('/api/v1/auth', deps.authRouter || defaultAuthRouter);
  app.use('/api/v1/users', deps.usersRouter || defaultUsersRouter);
  app.use('/api/v1', deps.settingsRouter || defaultSettingsRouter);
  app.use('/api/v1/enquiries', deps.enquiriesRouter || defaultEnquiriesRouter);
  app.use('/api/v1', deps.appointmentsRouter || defaultAppointmentsRouter);
  app.use('/api/v1', deps.intakeRouter || defaultIntakeRouter);
  app.use('/api/v1', deps.studentsRouter || defaultStudentsRouter);
  app.use('/api/v1/timetable', deps.timetableRouter || defaultTimetableRouter);
  app.use('/api/v1', deps.attendanceRouter || defaultAttendanceRouter);
  app.use('/api/v1', deps.staffRouter || defaultStaffRouter);
  app.use('/api/v1', deps.feesRouter || defaultFeesRouter);
  app.use('/api/v1/payments', deps.paymentsRouter || defaultPaymentsRouter);
  app.use('/api/v1/qr-proofs', deps.qrRouter || defaultQrRouter);
  app.use('/api/v1/receipts', deps.receiptsRouter || defaultReceiptsRouter);
  app.use('/api/v1/videos', deps.learnRouter || defaultLearnRouter);
  app.use('/api/v1', deps.reportsRouter || defaultReportsRouter);
  app.use('/api/v1/messages', deps.messagesRouter || defaultMessagesRouter);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

export default buildApp();

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import hpp from 'hpp';
import swaggerUi from 'swagger-ui-express';
import { appConfig } from './config/secrets.js';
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

  app.use(express.json({ limit: '1mb' }));
  app.use(hpp());
  app.use(globalLimiter);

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
  app.use('/api/v1/staff', deps.staffRouter || defaultStaffRouter);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

export default buildApp();

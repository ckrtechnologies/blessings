import { Router } from 'express';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { authorize } from '../../shared/middleware/authorize.js';
import { validate } from '../../shared/middleware/validate.js';
import { z } from '../../shared/docs/zod.js';
import { reportsController } from './controller.js';

export const collectionsQuery = z.object({
  from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});

export const staffReportQuery = z.object({
  month: z
    .string()
    .regex(/^\d{4}-\d{2}$/)
    .optional(),
});

export function createReportsRouter(controller = reportsController) {
  const router = Router();

  router.get('/dashboard', authenticate, authorize('super_admin', 'admin'), controller.dashboard);

  router.get(
    '/reports/collections',
    authenticate,
    authorize('super_admin', 'admin'),
    validate({ query: collectionsQuery }),
    controller.collections
  );

  router.get(
    '/reports/staff',
    authenticate,
    authorize('super_admin', 'admin'),
    validate({ query: staffReportQuery }),
    controller.staff
  );

  return router;
}

export default createReportsRouter();

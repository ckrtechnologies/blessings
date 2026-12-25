import { Router } from 'express';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { authorize } from '../../shared/middleware/authorize.js';
import { validate } from '../../shared/middleware/validate.js';
import { z } from '../../shared/docs/zod.js';
import { PaymentSourceEnum } from '../../models/index.js';
import { receiptsController } from './controller.js';

export const receiptIdParams = z.object({ id: z.string().uuid('Invalid receipt ID') });
export const listReceiptsQuery = z.object({
  q: z.string().trim().max(80).optional(),
  source: PaymentSourceEnum.optional(),
  from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});

export function createReceiptsRouter(controller = receiptsController) {
  const router = Router();

  router.get(
    '/',
    authenticate,
    authorize('super_admin', 'admin', 'parent'),
    validate({ query: listReceiptsQuery }),
    controller.list
  );

  router.get(
    '/:id/pdf',
    authenticate,
    authorize('front_desk', 'super_admin', 'admin', 'parent'),
    validate({ params: receiptIdParams }),
    controller.pdf
  );

  return router;
}

export default createReceiptsRouter();

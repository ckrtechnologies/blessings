import { Router } from 'express';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { authorize } from '../../shared/middleware/authorize.js';
import { validate } from '../../shared/middleware/validate.js';
import { paymentsController } from './controller.js';
import { createOrderBody, offlinePaymentBody, orderIdParams } from './validation.js';

export function createPaymentsRouter(controller = paymentsController) {
  const router = Router();

  router.post(
    '/orders',
    authenticate,
    authorize('parent', 'super_admin', 'front_desk'),
    validate({ body: createOrderBody }),
    controller.createOrder
  );

  router.get(
    '/orders/:id',
    authenticate,
    authorize('parent', 'super_admin', 'front_desk'),
    validate({ params: orderIdParams }),
    controller.getOrder
  );

  router.post(
    '/offline',
    authenticate,
    authorize('super_admin', 'admin', 'front_desk'),
    validate({ body: offlinePaymentBody }),
    controller.offlinePayment
  );

  return router;
}

export default createPaymentsRouter();

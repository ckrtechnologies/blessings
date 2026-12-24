import { Router } from 'express';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { authorize } from '../../shared/middleware/authorize.js';
import { validate } from '../../shared/middleware/validate.js';
import { qrController } from './controller.js';
import { listQrQuery, qrProofIdParams, rejectQrBody, submitQrBody } from './validation.js';

export function createQrRouter(controller = qrController) {
  const router = Router();

  router.get(
    '/',
    authenticate,
    authorize('super_admin', 'admin'),
    validate({ query: listQrQuery }),
    controller.list
  );

  router.post(
    '/',
    authenticate,
    authorize('parent', 'super_admin'),
    validate({ body: submitQrBody }),
    controller.submit
  );

  router.post(
    '/:id/verify',
    authenticate,
    authorize('super_admin', 'admin'),
    validate({ params: qrProofIdParams }),
    controller.verify
  );

  router.post(
    '/:id/reject',
    authenticate,
    authorize('super_admin', 'admin'),
    validate({ params: qrProofIdParams, body: rejectQrBody }),
    controller.reject
  );

  return router;
}

export default createQrRouter();

import { Router } from 'express';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { authorize } from '../../shared/middleware/authorize.js';
import { validate } from '../../shared/middleware/validate.js';
import { feesController } from './controller.js';
import {
  feeIdParams,
  listDuesQuery,
  putFeeSlabsBody,
  studentIdParams,
} from './validation.js';

export function createFeesRouter(controller = feesController) {
  const router = Router();

  router.get(
    '/fee-slabs',
    authenticate,
    authorize('front_desk', 'super_admin', 'admin'),
    controller.listSlabs
  );

  router.put(
    '/fee-slabs',
    authenticate,
    authorize('super_admin'),
    validate({ body: putFeeSlabsBody }),
    controller.replaceSlabs
  );

  router.get(
    '/students/:id/ledger',
    authenticate,
    authorize('front_desk', 'super_admin', 'admin', 'parent'),
    validate({ params: studentIdParams }),
    controller.studentLedger
  );

  router.get(
    '/dues',
    authenticate,
    authorize('front_desk', 'super_admin', 'admin'),
    validate({ query: listDuesQuery }),
    controller.listDues
  );

  router.post(
    '/fees/:id/remind',
    authenticate,
    authorize('super_admin', 'admin'),
    validate({ params: feeIdParams }),
    controller.sendReminder
  );

  return router;
}

export default createFeesRouter();

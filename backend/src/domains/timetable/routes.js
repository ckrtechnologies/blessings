import { Router } from 'express';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { authorize } from '../../shared/middleware/authorize.js';
import { validate } from '../../shared/middleware/validate.js';
import { timetableController } from './controller.js';
import { createSlotsBody, listTimetableQuery, patchSlotBody, slotIdParams } from './validation.js';

export function createTimetableRouter(controller = timetableController) {
  const router = Router();

  router.get(
    '/',
    authenticate,
    authorize('front_desk', 'super_admin', 'admin'),
    validate({ query: listTimetableQuery }),
    controller.list
  );

  router.post(
    '/slots',
    authenticate,
    authorize('front_desk', 'super_admin'),
    validate({ body: createSlotsBody }),
    controller.create
  );

  router.patch(
    '/slots/:id',
    authenticate,
    authorize('front_desk', 'super_admin'),
    validate({ params: slotIdParams, body: patchSlotBody }),
    controller.patch
  );

  return router;
}

export default createTimetableRouter();

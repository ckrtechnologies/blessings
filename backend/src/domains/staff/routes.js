import { Router } from 'express';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { authorize } from '../../shared/middleware/authorize.js';
import { validate } from '../../shared/middleware/validate.js';
import { staffController } from './controller.js';
import {
  applyLeaveBody,
  decideLeaveBody,
  leaveIdParams,
  listLeaveQuery,
  putLeavePolicyBody,
  staffBoardQuery,
  staffMonthQuery,
} from './validation.js';

export function createStaffRouter(controller = staffController) {
  const router = Router();

  router.post(
    '/staff/check-in',
    authenticate,
    authorize('therapist', 'front_desk'),
    controller.checkIn
  );

  router.post(
    '/staff/check-out',
    authenticate,
    authorize('therapist', 'front_desk'),
    controller.checkOut
  );

  router.get(
    '/staff/me/attendance',
    authenticate,
    authorize('therapist', 'front_desk'),
    validate({ query: staffMonthQuery }),
    controller.myAttendance
  );

  router.get(
    '/staff/attendance',
    authenticate,
    authorize('super_admin', 'admin'),
    validate({ query: staffBoardQuery }),
    controller.staffBoard
  );

  router.get('/staff/me/leave', authenticate, authorize('therapist', 'front_desk'), controller.myLeave);

  router.post(
    '/staff/me/leave',
    authenticate,
    authorize('therapist', 'front_desk'),
    validate({ body: applyLeaveBody }),
    controller.applyLeave
  );

  router.get(
    '/leave-requests',
    authenticate,
    authorize('super_admin', 'admin'),
    validate({ query: listLeaveQuery }),
    controller.listLeaveRequests
  );

  router.post(
    '/leave-requests/:id/decide',
    authenticate,
    authorize('super_admin'),
    validate({ params: leaveIdParams, body: decideLeaveBody }),
    controller.decideLeave
  );

  router.get('/leave-policy', authenticate, controller.getLeavePolicy);

  router.put(
    '/leave-policy',
    authenticate,
    authorize('super_admin'),
    validate({ body: putLeavePolicyBody }),
    controller.updateLeavePolicy
  );

  return router;
}

export default createStaffRouter();

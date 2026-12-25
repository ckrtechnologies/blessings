import { Router } from 'express';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { authorize } from '../../shared/middleware/authorize.js';
import { validate } from '../../shared/middleware/validate.js';
import { attendanceController } from './controller.js';
import {
  attendanceIdParams,
  markAttendanceBody,
  monthQuery,
  studentIdParams,
  updateAttendanceBody,
} from './validation.js';

export function createAttendanceRouter(controller = attendanceController) {
  const router = Router();

  router.get('/therapist/today', authenticate, authorize('therapist'), controller.therapistToday);

  router.get('/therapist/students', authenticate, authorize('therapist'), controller.therapistStudents);

  router.get(
    '/therapist/students/:id',
    authenticate,
    authorize('therapist'),
    validate({ params: studentIdParams }),
    controller.therapistStudentDetail
  );

  router.post(
    '/sessions/attendance',
    authenticate,
    authorize('therapist', 'super_admin'),
    validate({ body: markAttendanceBody }),
    controller.markSession
  );

  router.put(
    '/sessions/attendance/:id',
    authenticate,
    authorize('therapist', 'super_admin'),
    validate({ params: attendanceIdParams, body: updateAttendanceBody }),
    controller.updateSession
  );

  router.get(
    '/therapist/log',
    authenticate,
    authorize('therapist'),
    validate({ query: monthQuery }),
    controller.therapistLog
  );

  router.get(
    '/reports/attendance',
    authenticate,
    authorize('super_admin', 'admin'),
    validate({ query: monthQuery }),
    controller.reportAttendance
  );

  router.get(
    '/students/:id/attendance',
    authenticate,
    authorize('front_desk', 'super_admin', 'admin', 'parent'),
    validate({ params: studentIdParams }),
    controller.studentAttendance
  );

  router.get(
    '/attendance',
    authenticate,
    authorize('front_desk', 'super_admin', 'admin'),
    controller.listAll
  );

  return router;
}

export default createAttendanceRouter();

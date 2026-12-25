import { Router } from 'express';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { authorize } from '../../shared/middleware/authorize.js';
import { validate } from '../../shared/middleware/validate.js';
import { studentsController } from './controller.js';
import {
  admitStudentBody,
  listStudentsQuery,
  replaceEnrolmentsBody,
  searchQuery,
  studentIdParams,
  studentViewQuery,
  updateStudentBody,
} from './validation.js';

export function createStudentsRouter(controller = studentsController) {
  const router = Router();

  router.get(
    '/search',
    authenticate,
    authorize('front_desk', 'super_admin', 'admin'),
    validate({ query: searchQuery }),
    controller.search
  );

  router.get(
    '/students',
    authenticate,
    authorize('front_desk', 'super_admin', 'admin'),
    validate({ query: listStudentsQuery }),
    controller.list
  );

  router.get(
    '/students/:id',
    authenticate,
    authorize('front_desk', 'super_admin', 'admin', 'parent'),
    validate({ params: studentIdParams, query: studentViewQuery }),
    controller.getOne
  );

  router.post(
    '/students',
    authenticate,
    authorize('super_admin', 'front_desk'),
    validate({ body: admitStudentBody }),
    controller.admit
  );

  router.patch(
    '/students/:id',
    authenticate,
    authorize('super_admin', 'front_desk'),
    validate({ params: studentIdParams, body: updateStudentBody }),
    controller.update
  );

  router.put(
    '/students/:id/enrolments',
    authenticate,
    authorize('super_admin', 'front_desk'),
    validate({ params: studentIdParams, body: replaceEnrolmentsBody }),
    controller.replaceEnrolments
  );

  router.delete(
    '/students/:id',
    authenticate,
    authorize('super_admin', 'admin', 'front_desk'),
    validate({ params: studentIdParams }),
    controller.remove
  );

  return router;
}

export default createStudentsRouter();

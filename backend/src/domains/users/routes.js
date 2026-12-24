import { Router } from 'express';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { authorize } from '../../shared/middleware/authorize.js';
import { validate } from '../../shared/middleware/validate.js';
import { usersController } from './controller.js';
import {
  createUserBody,
  listUsersQuery,
  resetPasswordBody,
  updateUserBody,
  userIdParams,
} from './validation.js';

export function createUsersRouter(controller = usersController) {
  const router = Router();

  router.use(authenticate);

  router.get('/guests', authorize('super_admin', 'admin', 'front_desk'), controller.listGuestUsers);
  router.get(
    '/',
    authorize('super_admin', 'admin'),
    validate({ query: listUsersQuery }),
    controller.listUsers
  );
  router.post(
    '/',
    authorize('super_admin'),
    validate({ body: createUserBody }),
    controller.createUser
  );
  router.patch(
    '/:id',
    authorize('super_admin'),
    validate({ params: userIdParams, body: updateUserBody }),
    controller.updateUser
  );
  router.post(
    '/:id/reset-password',
    authorize('super_admin'),
    validate({ params: userIdParams, body: resetPasswordBody }),
    controller.resetPassword
  );

  return router;
}

export default createUsersRouter();

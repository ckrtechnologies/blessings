import { Router } from 'express';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { validate } from '../../shared/middleware/validate.js';
import { authController } from './controller.js';
import { changePasswordBody, guestSignupBody, loginBody, refreshBody, updateProfileBody, uploadAvatarBody } from './validation.js';

export function createAuthRouter(controller = authController) {
  const router = Router();

  router.post('/login', validate({ body: loginBody }), controller.login);
  router.post('/guest', validate({ body: guestSignupBody }), controller.guestSignup);
  router.post('/refresh', validate({ body: refreshBody }), controller.refresh);
  router.post('/logout', authenticate, controller.logout);
  router.post('/change-password', authenticate, validate({ body: changePasswordBody }), controller.changePassword);
  router.get('/me', authenticate, controller.me);
  router.patch('/me', authenticate, validate({ body: updateProfileBody }), controller.updateMe);
  router.post('/me/avatar', authenticate, validate({ body: uploadAvatarBody }), controller.uploadAvatar);

  return router;
}

export default createAuthRouter();

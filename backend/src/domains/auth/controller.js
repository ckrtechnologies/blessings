import { respond } from '../../shared/http/respond.js';
import { authService } from './service.js';

export function createAuthController(service = authService) {
  return {
    async login(req, res) {
      const result = await service.login({
        ...req.validated.body,
        deviceInfo: req.headers['user-agent'] || null,
      });
      return respond.ok(res, result);
    },

    async guestSignup(req, res) {
      const result = await service.guestSignup(req.validated.body);
      return respond.created(res, result);
    },

    async refresh(req, res) {
      const result = await service.refresh({
        refreshToken: req.validated.body.refreshToken,
        deviceInfo: req.headers['user-agent'] || null,
      });
      return respond.ok(res, result);
    },

    async logout(req, res) {
      const result = await service.logout({
        userId: req.user?.id,
        refreshToken: req.body?.refreshToken,
      });
      return respond.ok(res, result);
    },

    async changePassword(req, res) {
      const result = await service.changePassword({
        userId: req.user.id,
        ...req.validated.body,
      });
      return respond.ok(res, result);
    },

    async me(req, res) {
      return respond.ok(res, { user: req.user });
    },
  };
}

export const authController = createAuthController();

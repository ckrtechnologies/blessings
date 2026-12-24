import { respond } from '../../shared/http/respond.js';
import { usersService } from './service.js';

export function createUsersController(service = usersService) {
  return {
    async listUsers(req, res) {
      const users = await service.listUsers(req.validated.query);
      return respond.ok(res, users);
    },

    async createUser(req, res) {
      const user = await service.createUser(req.validated.body);
      return respond.created(res, user);
    },

    async updateUser(req, res) {
      const user = await service.updateUser(req.validated.params.id, req.validated.body);
      return respond.ok(res, user);
    },

    async resetPassword(req, res) {
      const result = await service.resetPassword(
        req.validated.params.id,
        req.validated.body.newPassword
      );
      return respond.ok(res, result);
    },

    async listGuestUsers(_req, res) {
      const guests = await service.listGuestUsers();
      return respond.ok(res, guests);
    },
  };
}

export const usersController = createUsersController();

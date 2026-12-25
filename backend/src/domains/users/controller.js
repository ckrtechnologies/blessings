import { Forbidden } from '../../shared/errors/index.js';
import { respond } from '../../shared/http/respond.js';
import { usersService } from './service.js';

export function createUsersController(service = usersService) {
  return {
    async listUsers(req, res) {
      const query = req.user?.role === 'front_desk' ? { ...req.validated.query, role: 'therapist' } : req.validated.query;
      const users = await service.listUsers(query);
      return respond.ok(res, users);
    },

    async createUser(req, res) {
      if (req.user?.role === 'front_desk' && req.validated.body.role !== 'therapist') {
        throw new Forbidden('FORBIDDEN', 'Front Desk can only create teacher accounts');
      }
      const user = await service.createUser(req.validated.body);
      return respond.created(res, user);
    },

    async updateUser(req, res) {
      if (req.user?.role === 'front_desk' && req.validated.body.adminAccess) {
        throw new Forbidden('FORBIDDEN', 'Front Desk cannot modify admin permissions');
      }
      const user = await service.updateUser(req.validated.params.id, req.validated.body);
      return respond.ok(res, user);
    },

    async resetPassword(req, res) {
      const result = await service.resetPassword(req.validated.params.id, req.validated.body.newPassword);
      return respond.ok(res, result);
    },

    async listGuestUsers(_req, res) {
      const guests = await service.listGuestUsers();
      return respond.ok(res, guests);
    },
  };
}

export const usersController = createUsersController();

import { respond } from '../../shared/http/respond.js';
import { staffService } from './service.js';

export function createStaffController(service = staffService) {
  return {
    async checkIn(req, res) {
      return respond.created(res, await service.checkIn(req.user.id));
    },

    async checkOut(req, res) {
      return respond.ok(res, await service.checkOut(req.user.id));
    },

    async myAttendance(req, res) {
      return respond.ok(
        res,
        await service.getMyAttendance(req.user.id, req.validated.query.month)
      );
    },

    async staffBoard(req, res) {
      return respond.ok(res, await service.getStaffBoard(req.validated.query.date));
    },

    async getLeavePolicy(_req, res) {
      return respond.ok(res, await service.getLeavePolicy());
    },

    async updateLeavePolicy(req, res) {
      return respond.ok(res, await service.updateLeavePolicy(req.validated.body));
    },

    async myLeave(req, res) {
      return respond.ok(res, await service.getMyLeave(req.user.id));
    },

    async applyLeave(req, res) {
      return respond.created(
        res,
        await service.applyLeave({ userId: req.user.id, input: req.validated.body })
      );
    },

    async listLeaveRequests(req, res) {
      return respond.ok(res, await service.listAllLeaveRequests(req.validated.query.status));
    },

    async decideLeave(req, res) {
      return respond.ok(
        res,
        await service.decideLeave({
          id: req.validated.params.id,
          input: req.validated.body,
          user: req.user,
        })
      );
    },
  };
}

export const staffController = createStaffController();

import { respond } from '../../shared/http/respond.js';
import { feesService } from './service.js';

export function createFeesController(service = feesService) {
  return {
    async listSlabs(_req, res) {
      return respond.ok(res, await service.listSlabs());
    },

    async replaceSlabs(req, res) {
      return respond.ok(
        res,
        await service.replaceSlabs({ ...req.validated.body, userId: req.user.id })
      );
    },

    async studentLedger(req, res) {
      return respond.ok(res, await service.getStudentLedger(req.validated.params.id));
    },

    async listDues(req, res) {
      return respond.ok(res, await service.listDues(req.validated.query.filter));
    },

    async sendReminder(req, res) {
      return respond.ok(res, await service.sendReminder(req.validated.params.id));
    },
  };
}

export const feesController = createFeesController();

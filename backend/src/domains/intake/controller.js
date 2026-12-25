import { respond } from '../../shared/http/respond.js';
import { intakeService } from './service.js';

export function createIntakeController(service = intakeService) {
  return {
    async sendLink(req, res) {
      const result = await service.sendIntakeLink({
        enquiryId: req.validated.params.id,
        user: req.user,
      });
      return respond.created(res, result);
    },

    async getPublicLink(req, res) {
      return respond.ok(res, await service.getPublicLink(req.validated.params.token));
    },

    async submitPublicLink(req, res) {
      const saved = await service.submitPublicLink({
        rawToken: req.validated.params.token,
        input: req.validated.body,
        ip: req.ip,
      });
      return respond.created(res, saved);
    },

    async submitPaper(req, res) {
      const saved = await service.submitPaperIntake({
        enquiryId: req.validated.params.id,
        input: req.validated.body,
        user: req.user,
        ip: req.ip,
      });
      return respond.ok(res, saved);
    },

    async getEnquiryIntake(req, res) {
      const intake = await service.getEnquiryIntake({
        enquiryId: req.validated.params.id,
        user: req.user,
        ip: req.ip,
      });
      return respond.ok(res, intake);
    },

    async uploadReport(req, res) {
      const saved = await service.uploadReport({
        enquiryId: req.validated.params.id,
        ...req.validated.body,
      });
      return respond.created(res, saved);
    },
  };
}

export const intakeController = createIntakeController();

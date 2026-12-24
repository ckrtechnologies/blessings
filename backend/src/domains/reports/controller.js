import { respond } from '../../shared/http/respond.js';
import { reportsService } from './service.js';

export function createReportsController(service = reportsService) {
  return {
    async dashboard(_req, res) {
      return respond.ok(res, await service.getDashboard());
    },

    async collections(req, res) {
      return respond.ok(res, await service.getCollectionsReport(req.validated.query));
    },

    async staff(req, res) {
      return respond.ok(res, await service.getStaffReport(req.validated.query.month));
    },
  };
}

export const reportsController = createReportsController();

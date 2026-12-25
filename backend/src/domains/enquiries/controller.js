import { respond } from '../../shared/http/respond.js';
import { enquiriesService } from './service.js';

export function createEnquiriesController(service = enquiriesService) {
  return {
    async list(req, res) {
      const { items, meta } = await service.listEnquiries(req.validated.query);
      return respond.ok(res, items, meta);
    },

    async create(req, res) {
      const created = await service.createEnquiry({
        input: req.validated.body,
        user: req.user,
      });
      return respond.created(res, created);
    },

    async update(req, res) {
      const updated = await service.updateEnquiry(req.validated.params.id, req.validated.body);
      return respond.ok(res, updated);
    },

    async listInteractions(req, res) {
      const items = await service.listInteractions(req.validated.params.id);
      return respond.ok(res, items);
    },

    async addInteraction(req, res) {
      const created = await service.addInteraction({
        enquiryId: req.validated.params.id,
        input: req.validated.body,
        user: req.user,
      });
      return respond.created(res, created);
    },

    async remove(req, res) {
      const result = await service.deleteEnquiry(req.validated.params.id);
      return respond.ok(res, result);
    },
  };
}

export const enquiriesController = createEnquiriesController();

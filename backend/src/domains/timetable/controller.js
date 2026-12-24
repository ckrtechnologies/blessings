import { respond } from '../../shared/http/respond.js';
import { timetableService } from './service.js';

export function createTimetableController(service = timetableService) {
  return {
    async list(req, res) {
      return respond.ok(res, await service.listSlots(req.validated.query));
    },

    async create(req, res) {
      const created = await service.createSlots({
        input: req.validated.body,
        user: req.user,
      });
      return respond.created(res, created);
    },

    async patch(req, res) {
      const updated = await service.patchSlot({
        id: req.validated.params.id,
        input: req.validated.body,
        user: req.user,
      });
      return respond.ok(res, updated);
    },
  };
}

export const timetableController = createTimetableController();

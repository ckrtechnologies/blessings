import { respond } from '../../shared/http/respond.js';
import { appointmentsService } from './service.js';

export function createAppointmentsController(service = appointmentsService) {
  return {
    async getOwnerSlots(req, res) {
      return respond.ok(res, await service.getOwnerSlots(req.validated.query));
    },

    async bookEnquiryAppointment(req, res) {
      const appt = await service.bookEnquiryAppointment({
        enquiryId: req.validated.params.id,
        ...req.validated.body,
        user: req.user,
      });
      return respond.created(res, appt);
    },

    async bookPtmAppointment(req, res) {
      const appt = await service.bookPtmAppointment({
        ...req.validated.body,
        user: req.user,
      });
      return respond.created(res, appt);
    },

    async listAppointments(req, res) {
      return respond.ok(res, await service.listAppointments(req.validated.query));
    },

    async patchAppointment(req, res) {
      const updated = await service.patchAppointment({
        id: req.validated.params.id,
        input: req.validated.body,
        user: req.user,
      });
      return respond.ok(res, updated);
    },

    async deleteAppointment(req, res) {
      return respond.ok(res, await service.deleteAppointment(req.validated.params.id));
    },
  };
}

export const appointmentsController = createAppointmentsController();

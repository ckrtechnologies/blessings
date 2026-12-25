import { Router } from 'express';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { authorize } from '../../shared/middleware/authorize.js';
import { validate } from '../../shared/middleware/validate.js';
import { appointmentsController } from './controller.js';
import {
  appointmentIdParams,
  bookEnquiryApptBody,
  bookPtmBody,
  enquiryIdParams,
  listAppointmentsQuery,
  ownerSlotsQuery,
  patchAppointmentBody,
} from './validation.js';

export function createAppointmentsRouter(controller = appointmentsController) {
  const router = Router();

  router.get(
    '/owner/slots',
    authenticate,
    authorize('front_desk', 'super_admin', 'admin', 'guest', 'parent'),
    validate({ query: ownerSlotsQuery }),
    controller.getOwnerSlots
  );

  router.post(
    '/enquiries/:id/appointment',
    authenticate,
    authorize('front_desk', 'super_admin', 'guest'),
    validate({ params: enquiryIdParams, body: bookEnquiryApptBody }),
    controller.bookEnquiryAppointment
  );

  router.post(
    '/appointments/ptm',
    authenticate,
    authorize('parent', 'front_desk', 'super_admin'),
    validate({ body: bookPtmBody }),
    controller.bookPtmAppointment
  );

  router.get(
    '/appointments',
    authenticate,
    authorize('front_desk', 'super_admin', 'admin', 'parent'),
    validate({ query: listAppointmentsQuery }),
    controller.listAppointments
  );

  router.patch(
    '/appointments/:id',
    authenticate,
    authorize('front_desk', 'super_admin'),
    validate({ params: appointmentIdParams, body: patchAppointmentBody }),
    controller.patchAppointment
  );

  router.delete(
    '/appointments/:id',
    authenticate,
    authorize('front_desk', 'super_admin'),
    validate({ params: appointmentIdParams }),
    controller.deleteAppointment
  );

  return router;
}

export default createAppointmentsRouter();

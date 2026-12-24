import { registry } from '../../shared/docs/registry.js';
import { envelope, errorResponses } from '../../shared/docs/common.js';
import { z } from '../../shared/docs/zod.js';
import {
  appointmentIdParams,
  bookEnquiryApptBody,
  bookPtmBody,
  enquiryIdParams,
  listAppointmentsQuery,
  ownerSlotsQuery,
  patchAppointmentBody,
} from './validation.js';

registry.registerPath({
  method: 'get',
  path: '/owner/slots',
  tags: ['Appointments'],
  operationId: 'appointments_owner_slots',
  security: [{ bearerAuth: [] }],
  summary: 'Get available OPD or PTM slots for a date (respects holidays & blocked dates)',
  request: { query: ownerSlotsQuery },
  responses: {
    200: envelope(z.record(z.any()), 'Slots list'),
    ...errorResponses([401, 403, 422]),
  },
});

registry.registerPath({
  method: 'post',
  path: '/enquiries/{id}/appointment',
  tags: ['Appointments'],
  operationId: 'appointments_book_opd',
  security: [{ bearerAuth: [] }],
  summary: 'Book OPD appointment for an enquiry',
  request: {
    params: enquiryIdParams,
    body: { content: { 'application/json': { schema: bookEnquiryApptBody } } },
  },
  responses: {
    201: envelope(z.record(z.any()), 'Appointment booked'),
    ...errorResponses([401, 403, 409, 422]),
  },
});

registry.registerPath({
  method: 'post',
  path: '/appointments/ptm',
  tags: ['Appointments'],
  operationId: 'appointments_book_ptm',
  security: [{ bearerAuth: [] }],
  summary: 'Book PTM appointment (Registered Parent, Front Desk, or Super Admin)',
  request: { body: { content: { 'application/json': { schema: bookPtmBody } } } },
  responses: {
    201: envelope(z.record(z.any()), 'PTM booked'),
    ...errorResponses([401, 403, 409, 422]),
  },
});

registry.registerPath({
  method: 'get',
  path: '/appointments',
  tags: ['Appointments'],
  operationId: 'appointments_list',
  security: [{ bearerAuth: [] }],
  summary: 'List OPD & PTM appointments',
  request: { query: listAppointmentsQuery },
  responses: {
    200: envelope(z.array(z.record(z.any())), 'Appointments list'),
    ...errorResponses([401, 403]),
  },
});

registry.registerPath({
  method: 'patch',
  path: '/appointments/{id}',
  tags: ['Appointments'],
  operationId: 'appointments_patch',
  security: [{ bearerAuth: [] }],
  summary: 'Reschedule or update appointment status',
  request: {
    params: appointmentIdParams,
    body: { content: { 'application/json': { schema: patchAppointmentBody } } },
  },
  responses: {
    200: envelope(z.record(z.any()), 'Appointment updated'),
    ...errorResponses([400, 401, 403, 404, 409, 422]),
  },
});

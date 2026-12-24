import { registry } from '../../shared/docs/registry.js';
import { envelope, errorResponses } from '../../shared/docs/common.js';
import { z } from '../../shared/docs/zod.js';
import { createSlotsBody, listTimetableQuery, patchSlotBody, slotIdParams } from './validation.js';

registry.registerPath({
  method: 'get',
  path: '/timetable',
  tags: ['Timetable'],
  operationId: 'timetable_list',
  security: [{ bearerAuth: [] }],
  summary: 'List valid timetable slots on a date',
  request: { query: listTimetableQuery },
  responses: {
    200: envelope(z.array(z.record(z.any())), 'Timetable slots'),
    ...errorResponses([401, 403]),
  },
});

registry.registerPath({
  method: 'post',
  path: '/timetable/slots',
  tags: ['Timetable'],
  operationId: 'timetable_create_slots',
  security: [{ bearerAuth: [] }],
  summary: 'Book weekly therapy session slots (clash-checked)',
  request: { body: { content: { 'application/json': { schema: createSlotsBody } } } },
  responses: {
    201: envelope(z.array(z.record(z.any())), 'Slots created'),
    ...errorResponses([400, 401, 403, 404, 409, 422]),
  },
});

registry.registerPath({
  method: 'patch',
  path: '/timetable/slots/{id}',
  tags: ['Timetable'],
  operationId: 'timetable_patch_slot',
  security: [{ bearerAuth: [] }],
  summary: 'Update or cancel a timetable slot from a date forward',
  request: {
    params: slotIdParams,
    body: { content: { 'application/json': { schema: patchSlotBody } } },
  },
  responses: {
    200: envelope(z.record(z.any()), 'Slot updated'),
    ...errorResponses([401, 403, 404, 409, 422]),
  },
});

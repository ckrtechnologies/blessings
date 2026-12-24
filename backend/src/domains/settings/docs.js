import { registry } from '../../shared/docs/registry.js';
import { envelope, errorResponses } from '../../shared/docs/common.js';
import { z } from '../../shared/docs/zod.js';
import {
  createHolidayBody,
  createRoomBody,
  createTherapyTypeBody,
  updateAvailabilityBody,
  updateSettingsBody,
} from './validation.js';

registry.registerPath({
  method: 'get',
  path: '/settings',
  tags: ['Settings'],
  operationId: 'settings_get',
  security: [{ bearerAuth: [] }],
  summary: 'Get centre settings & operating window',
  responses: { 200: envelope(z.record(z.any()), 'Centre settings'), ...errorResponses([401]) },
});

registry.registerPath({
  method: 'patch',
  path: '/settings',
  tags: ['Settings'],
  operationId: 'settings_update',
  security: [{ bearerAuth: [] }],
  summary: 'Update centre settings (super_admin)',
  request: { body: { content: { 'application/json': { schema: updateSettingsBody } } } },
  responses: {
    200: envelope(z.record(z.any()), 'Updated settings'),
    ...errorResponses([401, 403, 422]),
  },
});

registry.registerPath({
  method: 'get',
  path: '/owner/availability',
  tags: ['Availability'],
  operationId: 'availability_get',
  security: [{ bearerAuth: [] }],
  summary: 'Get Manpreet Ma’am OPD & PTM slot availability',
  responses: { 200: envelope(z.record(z.any()), 'OPD and PTM slots'), ...errorResponses([401]) },
});

registry.registerPath({
  method: 'put',
  path: '/owner/availability',
  tags: ['Availability'],
  operationId: 'availability_update',
  security: [{ bearerAuth: [] }],
  summary: 'Update OPD or PTM slot availability (super_admin)',
  request: { body: { content: { 'application/json': { schema: updateAvailabilityBody } } } },
  responses: {
    200: envelope(z.record(z.any()), 'Updated availability'),
    ...errorResponses([401, 403, 422]),
  },
});

registry.registerPath({
  method: 'get',
  path: '/holidays',
  tags: ['Holidays'],
  operationId: 'holidays_list',
  security: [{ bearerAuth: [] }],
  summary: 'List centre holidays',
  responses: { 200: envelope(z.array(z.record(z.any())), 'Holidays'), ...errorResponses([401]) },
});

registry.registerPath({
  method: 'post',
  path: '/holidays',
  tags: ['Holidays'],
  operationId: 'holidays_create',
  security: [{ bearerAuth: [] }],
  summary: 'Create centre holiday (super_admin)',
  request: { body: { content: { 'application/json': { schema: createHolidayBody } } } },
  responses: {
    201: envelope(z.record(z.any()), 'Holiday created'),
    ...errorResponses([401, 403, 409, 422]),
  },
});

registry.registerPath({
  method: 'get',
  path: '/rooms',
  tags: ['Rooms'],
  operationId: 'rooms_list',
  security: [{ bearerAuth: [] }],
  summary: 'List therapy rooms',
  responses: { 200: envelope(z.array(z.record(z.any())), 'Rooms'), ...errorResponses([401]) },
});

registry.registerPath({
  method: 'post',
  path: '/rooms',
  tags: ['Rooms'],
  operationId: 'rooms_create',
  security: [{ bearerAuth: [] }],
  summary: 'Create therapy room (super_admin)',
  request: { body: { content: { 'application/json': { schema: createRoomBody } } } },
  responses: {
    201: envelope(z.record(z.any()), 'Room created'),
    ...errorResponses([401, 403, 409, 422]),
  },
});

registry.registerPath({
  method: 'get',
  path: '/therapy-types',
  tags: ['Therapy Types'],
  operationId: 'therapy_types_list',
  security: [{ bearerAuth: [] }],
  summary: 'List active therapy types',
  responses: {
    200: envelope(z.array(z.record(z.any())), 'Therapy types'),
    ...errorResponses([401]),
  },
});

registry.registerPath({
  method: 'post',
  path: '/therapy-types',
  tags: ['Therapy Types'],
  operationId: 'therapy_types_create',
  security: [{ bearerAuth: [] }],
  summary: 'Create therapy type (super_admin)',
  request: { body: { content: { 'application/json': { schema: createTherapyTypeBody } } } },
  responses: {
    201: envelope(z.record(z.any()), 'Therapy type created'),
    ...errorResponses([401, 403, 409, 422]),
  },
});

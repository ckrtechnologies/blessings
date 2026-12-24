import { registry } from '../../shared/docs/registry.js';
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
  security: [{ bearerAuth: [] }],
  summary: 'Get centre settings & operating window',
  responses: { 200: { description: 'Centre settings' } },
});

registry.registerPath({
  method: 'patch',
  path: '/settings',
  tags: ['Settings'],
  security: [{ bearerAuth: [] }],
  summary: 'Update centre settings (super_admin)',
  request: { body: { content: { 'application/json': { schema: updateSettingsBody } } } },
  responses: { 200: { description: 'Updated settings' } },
});

registry.registerPath({
  method: 'get',
  path: '/owner/availability',
  tags: ['Availability'],
  security: [{ bearerAuth: [] }],
  summary: 'Get Manpreet Ma’am OPD & PTM slot availability',
  responses: { 200: { description: 'OPD and PTM slots' } },
});

registry.registerPath({
  method: 'put',
  path: '/owner/availability',
  tags: ['Availability'],
  security: [{ bearerAuth: [] }],
  summary: 'Update OPD or PTM slot availability (super_admin)',
  request: { body: { content: { 'application/json': { schema: updateAvailabilityBody } } } },
  responses: { 200: { description: 'Updated availability' } },
});

registry.registerPath({
  method: 'post',
  path: '/holidays',
  tags: ['Holidays'],
  security: [{ bearerAuth: [] }],
  summary: 'Create centre holiday (super_admin)',
  request: { body: { content: { 'application/json': { schema: createHolidayBody } } } },
  responses: { 201: { description: 'Holiday created' } },
});

registry.registerPath({
  method: 'post',
  path: '/rooms',
  tags: ['Rooms'],
  security: [{ bearerAuth: [] }],
  summary: 'Create therapy room (super_admin)',
  request: { body: { content: { 'application/json': { schema: createRoomBody } } } },
  responses: { 201: { description: 'Room created' } },
});

registry.registerPath({
  method: 'post',
  path: '/therapy-types',
  tags: ['Therapy Types'],
  security: [{ bearerAuth: [] }],
  summary: 'Create therapy type (super_admin)',
  request: { body: { content: { 'application/json': { schema: createTherapyTypeBody } } } },
  responses: { 201: { description: 'Therapy type created' } },
});

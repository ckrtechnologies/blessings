import { registry } from '../../shared/docs/registry.js';
import { z } from '../../shared/docs/zod.js';
import { guestSignupBody, loginBody, refreshBody } from './validation.js';

registry.registerPath({
  method: 'post',
  path: '/auth/login',
  tags: ['Auth'],
  summary: 'Staff or parent login with mobile & password',
  request: { body: { content: { 'application/json': { schema: loginBody } } } },
  responses: { 200: { description: 'Authenticated' } },
});

registry.registerPath({
  method: 'post',
  path: '/auth/guest',
  tags: ['Auth'],
  summary: 'Guest user signup/login (name + mobile)',
  request: { body: { content: { 'application/json': { schema: guestSignupBody } } } },
  responses: { 201: { description: 'Guest token issued' } },
});

registry.registerPath({
  method: 'post',
  path: '/auth/refresh',
  tags: ['Auth'],
  summary: 'Rotate refresh token',
  request: { body: { content: { 'application/json': { schema: refreshBody } } } },
  responses: { 200: { description: 'Tokens rotated' } },
});

registry.registerPath({
  method: 'get',
  path: '/auth/me',
  tags: ['Auth'],
  security: [{ bearerAuth: [] }],
  summary: 'Get current user profile',
  responses: { 200: { description: 'Current user', content: { 'application/json': { schema: z.object({ success: z.literal(true) }) } } } },
});

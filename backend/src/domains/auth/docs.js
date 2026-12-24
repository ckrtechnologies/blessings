import { registry } from '../../shared/docs/registry.js';
import { envelope, errorResponses } from '../../shared/docs/common.js';
import { z } from '../../shared/docs/zod.js';
import { guestSignupBody, loginBody, refreshBody } from './validation.js';

const AuthTokensOut = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  user: z.object({
    id: z.string().uuid(),
    name: z.string(),
    mobile: z.string(),
    role: z.string(),
  }),
});

registry.registerPath({
  method: 'post',
  path: '/auth/login',
  tags: ['Auth'],
  operationId: 'auth_login',
  summary: 'Staff or parent login with mobile & password',
  request: { body: { content: { 'application/json': { schema: loginBody } } } },
  responses: {
    200: envelope(AuthTokensOut, 'Authenticated'),
    ...errorResponses([401, 403, 422]),
  },
});

registry.registerPath({
  method: 'post',
  path: '/auth/guest',
  tags: ['Auth'],
  operationId: 'auth_guest',
  summary: 'Guest user signup/login (name + mobile)',
  request: { body: { content: { 'application/json': { schema: guestSignupBody } } } },
  responses: {
    201: envelope(AuthTokensOut, 'Guest token issued'),
    ...errorResponses([422]),
  },
});

registry.registerPath({
  method: 'post',
  path: '/auth/refresh',
  tags: ['Auth'],
  operationId: 'auth_refresh',
  summary: 'Rotate refresh token',
  request: { body: { content: { 'application/json': { schema: refreshBody } } } },
  responses: {
    200: envelope(AuthTokensOut, 'Tokens rotated'),
    ...errorResponses([401, 422]),
  },
});

registry.registerPath({
  method: 'get',
  path: '/auth/me',
  tags: ['Auth'],
  operationId: 'auth_me',
  security: [{ bearerAuth: [] }],
  summary: 'Get current user profile',
  responses: {
    200: envelope(z.object({ user: z.record(z.any()) }), 'Current user'),
    ...errorResponses([401]),
  },
});

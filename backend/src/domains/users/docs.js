import { registry } from '../../shared/docs/registry.js';
import { envelope, errorResponses } from '../../shared/docs/common.js';
import { z } from '../../shared/docs/zod.js';
import { createUserBody, listUsersQuery, updateUserBody, userIdParams } from './validation.js';

const UserOut = z.object({
  id: z.string().uuid(),
  name: z.string(),
  mobile: z.string(),
  role: z.string(),
  status: z.string(),
});

registry.registerPath({
  method: 'get',
  path: '/users',
  tags: ['Users'],
  operationId: 'users_list',
  security: [{ bearerAuth: [] }],
  summary: 'List staff & therapist users',
  request: { query: listUsersQuery },
  responses: { 200: envelope(z.array(UserOut), 'User list'), ...errorResponses([401, 403]) },
});

registry.registerPath({
  method: 'post',
  path: '/users',
  tags: ['Users'],
  operationId: 'users_create',
  security: [{ bearerAuth: [] }],
  summary: 'Create staff/front_desk/therapist user (super_admin)',
  request: { body: { content: { 'application/json': { schema: createUserBody } } } },
  responses: {
    201: envelope(UserOut, 'User created'),
    ...errorResponses([401, 403, 409, 422]),
  },
});

registry.registerPath({
  method: 'patch',
  path: '/users/{id}',
  tags: ['Users'],
  operationId: 'users_update',
  security: [{ bearerAuth: [] }],
  summary: 'Update user details or status',
  request: {
    params: userIdParams,
    body: { content: { 'application/json': { schema: updateUserBody } } },
  },
  responses: {
    200: envelope(UserOut, 'User updated'),
    ...errorResponses([401, 403, 404, 422]),
  },
});

registry.registerPath({
  method: 'get',
  path: '/users/guests',
  tags: ['Users'],
  operationId: 'users_guests',
  security: [{ bearerAuth: [] }],
  summary: 'List guest app signups',
  responses: {
    200: envelope(z.array(z.record(z.any())), 'Guest users master list'),
    ...errorResponses([401, 403]),
  },
});

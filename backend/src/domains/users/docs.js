import { registry } from '../../shared/docs/registry.js';
import { createUserBody, listUsersQuery, updateUserBody, userIdParams } from './validation.js';

registry.registerPath({
  method: 'get',
  path: '/users',
  tags: ['Users'],
  security: [{ bearerAuth: [] }],
  summary: 'List staff & therapist users',
  request: { query: listUsersQuery },
  responses: { 200: { description: 'User list' } },
});

registry.registerPath({
  method: 'post',
  path: '/users',
  tags: ['Users'],
  security: [{ bearerAuth: [] }],
  summary: 'Create staff/front_desk/therapist user (super_admin)',
  request: { body: { content: { 'application/json': { schema: createUserBody } } } },
  responses: { 201: { description: 'User created' } },
});

registry.registerPath({
  method: 'patch',
  path: '/users/{id}',
  tags: ['Users'],
  security: [{ bearerAuth: [] }],
  summary: 'Update user details or status',
  request: {
    params: userIdParams,
    body: { content: { 'application/json': { schema: updateUserBody } } },
  },
  responses: { 200: { description: 'User updated' } },
});

registry.registerPath({
  method: 'get',
  path: '/users/guests',
  tags: ['Users'],
  security: [{ bearerAuth: [] }],
  summary: 'List guest app signups',
  responses: { 200: { description: 'Guest users master list' } },
});

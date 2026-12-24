import { registry } from '../../shared/docs/registry.js';
import { envelope, errorResponses } from '../../shared/docs/common.js';
import { z } from '../../shared/docs/zod.js';
import {
  admitStudentBody,
  listStudentsQuery,
  replaceEnrolmentsBody,
  searchQuery,
  studentIdParams,
  studentViewQuery,
  updateStudentBody,
} from './validation.js';

registry.registerPath({
  method: 'get',
  path: '/search',
  tags: ['Students'],
  operationId: 'students_search',
  security: [{ bearerAuth: [] }],
  summary: 'Global search for children and parents',
  request: { query: searchQuery },
  responses: {
    200: envelope(z.array(z.record(z.any())), 'Search results'),
    ...errorResponses([401, 403, 422]),
  },
});

registry.registerPath({
  method: 'get',
  path: '/students',
  tags: ['Students'],
  operationId: 'students_list',
  security: [{ bearerAuth: [] }],
  summary: 'List students with filters',
  request: { query: listStudentsQuery },
  responses: {
    200: envelope(z.array(z.record(z.any())), 'Paginated students'),
    ...errorResponses([401, 403]),
  },
});

registry.registerPath({
  method: 'get',
  path: '/students/{id}',
  tags: ['Students'],
  operationId: 'students_get',
  security: [{ bearerAuth: [] }],
  summary: 'Student 360 or full view (FD receives no fee/health fields)',
  request: { params: studentIdParams, query: studentViewQuery },
  responses: {
    200: envelope(z.record(z.any()), 'Student detail'),
    ...errorResponses([401, 403, 404]),
  },
});

registry.registerPath({
  method: 'post',
  path: '/students',
  tags: ['Students'],
  operationId: 'students_admit',
  security: [{ bearerAuth: [] }],
  summary: 'Admit student (super_admin only)',
  request: { body: { content: { 'application/json': { schema: admitStudentBody } } } },
  responses: {
    201: envelope(z.record(z.any()), 'Student admitted'),
    ...errorResponses([401, 403, 409, 422]),
  },
});

registry.registerPath({
  method: 'patch',
  path: '/students/{id}',
  tags: ['Students'],
  operationId: 'students_update',
  security: [{ bearerAuth: [] }],
  summary: 'Update student plan/discount/status (super_admin only)',
  request: {
    params: studentIdParams,
    body: { content: { 'application/json': { schema: updateStudentBody } } },
  },
  responses: {
    200: envelope(z.record(z.any()), 'Student updated'),
    ...errorResponses([401, 403, 404, 422]),
  },
});

registry.registerPath({
  method: 'put',
  path: '/students/{id}/enrolments',
  tags: ['Students'],
  operationId: 'students_enrolments',
  security: [{ bearerAuth: [] }],
  summary: 'Replace student therapy & teacher allocations (super_admin only)',
  request: {
    params: studentIdParams,
    body: { content: { 'application/json': { schema: replaceEnrolmentsBody } } },
  },
  responses: {
    200: envelope(z.array(z.record(z.any())), 'Enrolments updated'),
    ...errorResponses([401, 403, 404, 422]),
  },
});

import { registry } from '../../shared/docs/registry.js';
import { envelope, errorResponses } from '../../shared/docs/common.js';
import { z } from '../../shared/docs/zod.js';
import { feeIdParams, listDuesQuery, putFeeSlabsBody, studentIdParams } from './validation.js';

registry.registerPath({
  method: 'get',
  path: '/fee-slabs',
  tags: ['Fees'],
  operationId: 'fees_list_slabs',
  security: [{ bearerAuth: [] }],
  summary: 'Get active hourly fee slabs',
  responses: { 200: envelope(z.array(z.record(z.any())), 'Fee slabs'), ...errorResponses([401, 403]) },
});

registry.registerPath({
  method: 'put',
  path: '/fee-slabs',
  tags: ['Fees'],
  operationId: 'fees_put_slabs',
  security: [{ bearerAuth: [] }],
  summary: 'Update fee slabs from effective date (super_admin)',
  request: { body: { content: { 'application/json': { schema: putFeeSlabsBody } } } },
  responses: {
    200: envelope(z.array(z.record(z.any())), 'Slabs updated'),
    ...errorResponses([401, 403, 422]),
  },
});

registry.registerPath({
  method: 'get',
  path: '/students/{id}/ledger',
  tags: ['Fees'],
  operationId: 'fees_student_ledger',
  security: [{ bearerAuth: [] }],
  summary: 'Student fee & payment ledger',
  request: { params: studentIdParams },
  responses: { 200: envelope(z.record(z.any()), 'Ledger'), ...errorResponses([401, 403, 404]) },
});

registry.registerPath({
  method: 'get',
  path: '/dues',
  tags: ['Fees'],
  operationId: 'fees_list_dues',
  security: [{ bearerAuth: [] }],
  summary: 'List due, overdue, and awaiting verification fees',
  request: { query: listDuesQuery },
  responses: { 200: envelope(z.array(z.record(z.any())), 'Dues list'), ...errorResponses([401, 403]) },
});

registry.registerPath({
  method: 'post',
  path: '/fees/{id}/remind',
  tags: ['Fees'],
  operationId: 'fees_send_reminder',
  security: [{ bearerAuth: [] }],
  summary: 'Send manual fee reminder (SA, Admin)',
  request: { params: feeIdParams },
  responses: { 200: envelope(z.record(z.any()), 'Queued'), ...errorResponses([401, 403, 404]) },
});

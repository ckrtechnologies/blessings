import { registry } from '../../shared/docs/registry.js';
import { envelope, errorResponses } from '../../shared/docs/common.js';
import { z } from '../../shared/docs/zod.js';
import {
  applyLeaveBody,
  decideLeaveBody,
  leaveIdParams,
  listLeaveQuery,
  putLeavePolicyBody,
  staffBoardQuery,
  staffMonthQuery,
} from './validation.js';

registry.registerPath({
  method: 'post',
  path: '/staff/check-in',
  tags: ['Staff'],
  operationId: 'staff_check_in',
  security: [{ bearerAuth: [] }],
  summary: 'Staff 1/day check-in (Therapist & Front Desk)',
  responses: {
    201: envelope(z.record(z.any()), 'Checked in'),
    ...errorResponses([401, 403, 409]),
  },
});

registry.registerPath({
  method: 'post',
  path: '/staff/check-out',
  tags: ['Staff'],
  operationId: 'staff_check_out',
  security: [{ bearerAuth: [] }],
  summary: 'Staff 1/day check-out (Therapist & Front Desk)',
  responses: {
    200: envelope(z.record(z.any()), 'Checked out'),
    ...errorResponses([401, 403, 409]),
  },
});

registry.registerPath({
  method: 'get',
  path: '/staff/me/attendance',
  tags: ['Staff'],
  operationId: 'staff_my_attendance',
  security: [{ bearerAuth: [] }],
  summary: 'Own monthly punch-in/out log',
  request: { query: staffMonthQuery },
  responses: { 200: envelope(z.record(z.any()), 'Monthly punch log'), ...errorResponses([401, 403]) },
});

registry.registerPath({
  method: 'get',
  path: '/staff/attendance',
  tags: ['Staff'],
  operationId: 'staff_board',
  security: [{ bearerAuth: [] }],
  summary: 'Daily staff attendance board (super_admin, admin)',
  request: { query: staffBoardQuery },
  responses: { 200: envelope(z.record(z.any()), 'Staff board'), ...errorResponses([401, 403]) },
});

registry.registerPath({
  method: 'get',
  path: '/staff/me/leave',
  tags: ['Staff'],
  operationId: 'staff_my_leave',
  security: [{ bearerAuth: [] }],
  summary: 'Own leave balances & requests',
  responses: { 200: envelope(z.record(z.any()), 'Leave balances'), ...errorResponses([401, 403]) },
});

registry.registerPath({
  method: 'post',
  path: '/staff/me/leave',
  tags: ['Staff'],
  operationId: 'staff_apply_leave',
  security: [{ bearerAuth: [] }],
  summary: 'Apply for leave (validates balance & notice rule)',
  request: { body: { content: { 'application/json': { schema: applyLeaveBody } } } },
  responses: {
    201: envelope(z.record(z.any()), 'Leave applied'),
    ...errorResponses([401, 403, 404, 422]),
  },
});

registry.registerPath({
  method: 'get',
  path: '/leave-requests',
  tags: ['Staff'],
  operationId: 'leave_requests_list',
  security: [{ bearerAuth: [] }],
  summary: 'List staff leave requests (SA, Admin)',
  request: { query: listLeaveQuery },
  responses: {
    200: envelope(z.array(z.record(z.any())), 'Leave requests'),
    ...errorResponses([401, 403]),
  },
});

registry.registerPath({
  method: 'post',
  path: '/leave-requests/{id}/decide',
  tags: ['Staff'],
  operationId: 'leave_requests_decide',
  security: [{ bearerAuth: [] }],
  summary: 'Approve or reject leave request (super_admin)',
  request: {
    params: leaveIdParams,
    body: { content: { 'application/json': { schema: decideLeaveBody } } },
  },
  responses: {
    200: envelope(z.record(z.any()), 'Decision saved'),
    ...errorResponses([401, 403, 404, 409, 422]),
  },
});

registry.registerPath({
  method: 'get',
  path: '/leave-policy',
  tags: ['Staff'],
  operationId: 'leave_policy_get',
  security: [{ bearerAuth: [] }],
  summary: 'Get leave categories & late threshold',
  responses: { 200: envelope(z.record(z.any()), 'Leave policy'), ...errorResponses([401]) },
});

registry.registerPath({
  method: 'put',
  path: '/leave-policy',
  tags: ['Staff'],
  operationId: 'leave_policy_put',
  security: [{ bearerAuth: [] }],
  summary: 'Update leave categories & policy (super_admin)',
  request: { body: { content: { 'application/json': { schema: putLeavePolicyBody } } } },
  responses: {
    200: envelope(z.record(z.any()), 'Policy updated'),
    ...errorResponses([401, 403, 422]),
  },
});

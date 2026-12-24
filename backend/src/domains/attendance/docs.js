import { registry } from '../../shared/docs/registry.js';
import { envelope, errorResponses } from '../../shared/docs/common.js';
import { z } from '../../shared/docs/zod.js';
import {
  attendanceIdParams,
  markAttendanceBody,
  monthQuery,
  studentIdParams,
  updateAttendanceBody,
} from './validation.js';

registry.registerPath({
  method: 'get',
  path: '/therapist/today',
  tags: ['Attendance'],
  operationId: 'therapist_today',
  security: [{ bearerAuth: [] }],
  summary: 'Therapist today dashboard (check-in + today sessions + health alerts)',
  responses: { 200: envelope(z.record(z.any()), 'Today summary'), ...errorResponses([401, 403]) },
});

registry.registerPath({
  method: 'get',
  path: '/therapist/students',
  tags: ['Attendance'],
  operationId: 'therapist_students',
  security: [{ bearerAuth: [] }],
  summary: 'List students allocated to the logged-in therapist',
  responses: {
    200: envelope(z.array(z.record(z.any())), 'Allocated students'),
    ...errorResponses([401, 403]),
  },
});

registry.registerPath({
  method: 'get',
  path: '/therapist/students/{id}',
  tags: ['Attendance'],
  operationId: 'therapist_student_detail',
  security: [{ bearerAuth: [] }],
  summary: 'Allocated student detail with health alerts (audit logged)',
  request: { params: studentIdParams },
  responses: {
    200: envelope(z.record(z.any()), 'Student detail'),
    ...errorResponses([401, 403, 404]),
  },
});

registry.registerPath({
  method: 'post',
  path: '/sessions/attendance',
  tags: ['Attendance'],
  operationId: 'sessions_mark_attendance',
  security: [{ bearerAuth: [] }],
  summary: 'Mark session attendance (Therapist today-only, Super Admin any date)',
  request: { body: { content: { 'application/json': { schema: markAttendanceBody } } } },
  responses: {
    201: envelope(z.record(z.any()), 'Attendance marked'),
    ...errorResponses([401, 403, 404, 409, 422]),
  },
});

registry.registerPath({
  method: 'put',
  path: '/sessions/attendance/{id}',
  tags: ['Attendance'],
  operationId: 'sessions_update_attendance',
  security: [{ bearerAuth: [] }],
  summary: 'Update session attendance mark/hours',
  request: {
    params: attendanceIdParams,
    body: { content: { 'application/json': { schema: updateAttendanceBody } } },
  },
  responses: {
    200: envelope(z.record(z.any()), 'Attendance updated'),
    ...errorResponses([401, 403, 404, 409, 422]),
  },
});

registry.registerPath({
  method: 'get',
  path: '/therapist/log',
  tags: ['Attendance'],
  operationId: 'therapist_month_log',
  security: [{ bearerAuth: [] }],
  summary: 'Therapist monthly session attendance log',
  request: { query: monthQuery },
  responses: { 200: envelope(z.record(z.any()), 'Monthly log'), ...errorResponses([401, 403]) },
});

registry.registerPath({
  method: 'get',
  path: '/reports/attendance',
  tags: ['Attendance'],
  operationId: 'reports_attendance',
  security: [{ bearerAuth: [] }],
  summary: 'Monthly student attendance vs plan hours report',
  request: { query: monthQuery },
  responses: {
    200: envelope(z.record(z.any()), 'Attendance report'),
    ...errorResponses([401, 403]),
  },
});

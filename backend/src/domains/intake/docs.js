import { registry } from '../../shared/docs/registry.js';
import { envelope, errorResponses } from '../../shared/docs/common.js';
import { z } from '../../shared/docs/zod.js';
import { enquiryIdParams, submitIntakeBody, tokenParams } from './validation.js';

registry.registerPath({
  method: 'post',
  path: '/enquiries/{id}/intake-link',
  tags: ['Intake'],
  operationId: 'intake_send_link',
  security: [{ bearerAuth: [] }],
  summary: 'Generate 7-day parent intake questionnaire link',
  request: { params: enquiryIdParams },
  responses: {
    201: envelope(z.record(z.any()), 'Link generated'),
    ...errorResponses([401, 403, 404]),
  },
});

registry.registerPath({
  method: 'put',
  path: '/enquiries/{id}/intake',
  tags: ['Intake'],
  operationId: 'intake_submit_paper',
  security: [{ bearerAuth: [] }],
  summary: 'Submit paper intake questionnaire (FD once, SA anytime)',
  request: {
    params: enquiryIdParams,
    body: { content: { 'application/json': { schema: submitIntakeBody } } },
  },
  responses: {
    200: envelope(z.record(z.any()), 'Intake saved'),
    ...errorResponses([401, 403, 404, 409, 422]),
  },
});

registry.registerPath({
  method: 'get',
  path: '/enquiries/{id}/intake',
  tags: ['Intake'],
  operationId: 'intake_get_health',
  security: [{ bearerAuth: [] }],
  summary: 'Read intake health record (SA & full Admin only; audit logged)',
  request: { params: enquiryIdParams },
  responses: {
    200: envelope(z.record(z.any()), 'Intake record'),
    ...errorResponses([401, 403, 404]),
  },
});

registry.registerPath({
  method: 'get',
  path: '/public/intake/{token}',
  tags: ['Intake'],
  operationId: 'intake_public_get',
  summary: 'Public intake form metadata by token',
  request: { params: tokenParams },
  responses: {
    200: envelope(z.record(z.any()), 'Enquiry summary'),
    ...errorResponses([404, 409]),
  },
});

registry.registerPath({
  method: 'post',
  path: '/public/intake/{token}',
  tags: ['Intake'],
  operationId: 'intake_public_submit',
  summary: 'Submit public parent intake questionnaire',
  request: {
    params: tokenParams,
    body: { content: { 'application/json': { schema: submitIntakeBody } } },
  },
  responses: {
    201: envelope(z.record(z.any()), 'Intake submitted'),
    ...errorResponses([404, 409, 422]),
  },
});

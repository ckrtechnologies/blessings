import { registry } from '../../shared/docs/registry.js';
import { envelope, errorResponses } from '../../shared/docs/common.js';
import { z } from '../../shared/docs/zod.js';
import { createEnquiryBody, enquiryIdParams, listEnquiriesQuery, updateEnquiryBody } from './validation.js';

registry.registerPath({
  method: 'get',
  path: '/enquiries',
  tags: ['Enquiries'],
  operationId: 'enquiries_list',
  security: [{ bearerAuth: [] }],
  summary: 'List enquiries with status & search filters',
  request: { query: listEnquiriesQuery },
  responses: {
    200: envelope(z.array(z.record(z.any())), 'Paginated enquiries'),
    ...errorResponses([401, 403]),
  },
});

registry.registerPath({
  method: 'post',
  path: '/enquiries',
  tags: ['Enquiries'],
  operationId: 'enquiries_create',
  security: [{ bearerAuth: [] }],
  summary: 'Create enquiry (Front Desk, Super Admin, or Guest App) with optional OPD booking',
  request: { body: { content: { 'application/json': { schema: createEnquiryBody } } } },
  responses: {
    201: envelope(z.record(z.any()), 'Enquiry created'),
    ...errorResponses([401, 403, 409, 422]),
  },
});

registry.registerPath({
  method: 'patch',
  path: '/enquiries/{id}',
  tags: ['Enquiries'],
  operationId: 'enquiries_update',
  security: [{ bearerAuth: [] }],
  summary: 'Update enquiry status / follow-up date',
  request: {
    params: enquiryIdParams,
    body: { content: { 'application/json': { schema: updateEnquiryBody } } },
  },
  responses: {
    200: envelope(z.record(z.any()), 'Enquiry updated'),
    ...errorResponses([401, 403, 404, 422]),
  },
});

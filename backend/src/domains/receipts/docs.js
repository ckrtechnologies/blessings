import { registry } from '../../shared/docs/registry.js';
import { envelope, errorResponses } from '../../shared/docs/common.js';
import { z } from '../../shared/docs/zod.js';
import { listReceiptsQuery, receiptIdParams } from './routes.js';

registry.registerPath({
  method: 'get',
  path: '/receipts',
  tags: ['Receipts'],
  operationId: 'receipts_list',
  security: [{ bearerAuth: [] }],
  summary: 'List generated receipts',
  request: { query: listReceiptsQuery },
  responses: { 200: envelope(z.array(z.record(z.any())), 'Receipts'), ...errorResponses([401, 403]) },
});

registry.registerPath({
  method: 'get',
  path: '/receipts/{id}/pdf',
  tags: ['Receipts'],
  operationId: 'receipts_pdf',
  security: [{ bearerAuth: [] }],
  summary: 'Download receipt PDF',
  request: { params: receiptIdParams },
  responses: {
    200: { description: 'PDF stream', content: { 'application/pdf': { schema: z.string() } } },
    ...errorResponses([401, 403, 404]),
  },
});

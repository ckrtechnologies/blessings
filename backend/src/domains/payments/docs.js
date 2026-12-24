import { registry } from '../../shared/docs/registry.js';
import { envelope, errorResponses } from '../../shared/docs/common.js';
import { z } from '../../shared/docs/zod.js';
import { createOrderBody, offlinePaymentBody, orderIdParams } from './validation.js';

registry.registerPath({
  method: 'post',
  path: '/payments/orders',
  tags: ['Payments'],
  operationId: 'payments_create_order',
  security: [{ bearerAuth: [] }],
  summary: 'Create server-priced gateway payment order (amount computed from DB)',
  request: { body: { content: { 'application/json': { schema: createOrderBody } } } },
  responses: {
    201: envelope(z.record(z.any()), 'Order created'),
    ...errorResponses([401, 403, 404, 409, 422]),
  },
});

registry.registerPath({
  method: 'get',
  path: '/payments/orders/{id}',
  tags: ['Payments'],
  operationId: 'payments_get_order',
  security: [{ bearerAuth: [] }],
  summary: 'Poll payment order status',
  request: { params: orderIdParams },
  responses: {
    200: envelope(z.record(z.any()), 'Order status'),
    ...errorResponses([401, 403, 404]),
  },
});

registry.registerPath({
  method: 'post',
  path: '/payments/offline',
  tags: ['Payments'],
  operationId: 'payments_offline',
  security: [{ bearerAuth: [] }],
  summary: 'Record offline payment (SA & Admin only; Front Desk receives 403)',
  request: { body: { content: { 'application/json': { schema: offlinePaymentBody } } } },
  responses: {
    201: envelope(z.record(z.any()), 'Payment settled and receipt issued'),
    ...errorResponses([401, 403, 404, 409, 422]),
  },
});

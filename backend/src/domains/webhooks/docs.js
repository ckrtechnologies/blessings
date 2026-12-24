import { registry } from '../../shared/docs/registry.js';
import { envelope, errorResponses } from '../../shared/docs/common.js';
import { z } from '../../shared/docs/zod.js';

registry.registerPath({
  method: 'post',
  path: '/webhooks/razorpay',
  tags: ['Webhooks'],
  operationId: 'webhooks_razorpay',
  summary: 'Razorpay payment webhook (HMAC-SHA256 verified, called by gateway only)',
  responses: {
    200: envelope(z.object({ received: z.boolean(), duplicate: z.boolean() }), 'Webhook accepted'),
    ...errorResponses([401]),
  },
});

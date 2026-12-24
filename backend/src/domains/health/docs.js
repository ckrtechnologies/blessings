import { registry } from '../../shared/docs/registry.js';
import { envelope } from '../../shared/docs/common.js';
import { z } from '../../shared/docs/zod.js';

registry.registerPath({
  method: 'get',
  path: '/health',
  tags: ['Health'],
  operationId: 'health_check',
  summary: 'API health check',
  responses: {
    200: envelope(z.object({ status: z.string(), service: z.string() }), 'Healthy'),
  },
});

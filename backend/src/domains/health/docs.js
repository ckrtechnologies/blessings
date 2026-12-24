import { registry } from '../../shared/docs/registry.js';
import { z } from '../../shared/docs/zod.js';

registry.registerPath({
  method: 'get',
  path: '/health',
  tags: ['Health'],
  summary: 'API health check',
  responses: {
    200: {
      description: 'Healthy',
      content: {
        'application/json': {
          schema: z.object({
            success: z.literal(true),
            data: z.object({ status: z.string(), service: z.string() }),
          }),
        },
      },
    },
  },
});

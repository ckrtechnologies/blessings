import { OpenApiGeneratorV31 } from '@asteasolutions/zod-to-openapi';
import { registry } from './registry.js';

export function buildOpenApiSpec() {
  const generator = new OpenApiGeneratorV31(registry.definitions);
  return generator.generateDocument({
    openapi: '3.1.0',
    info: {
      title: 'Blessings Therapy Centre API',
      version: '1.0.0',
      description: 'Generated from Zod domain schemas (ckr-backend-node)',
    },
    servers: [{ url: '/api/v1' }],
  });
}

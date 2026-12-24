import { OpenApiGeneratorV31 } from '@asteasolutions/zod-to-openapi';
import { registry } from './registry.js';

import '../../domains/health/docs.js';
import '../../domains/auth/docs.js';
import '../../domains/users/docs.js';
import '../../domains/settings/docs.js';
import '../../domains/enquiries/docs.js';
import '../../domains/appointments/docs.js';
import '../../domains/intake/docs.js';
import '../../domains/students/docs.js';
import '../../domains/timetable/docs.js';
import '../../domains/attendance/docs.js';
import '../../domains/staff/docs.js';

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

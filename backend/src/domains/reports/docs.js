import { registry } from '../../shared/docs/registry.js';
import { envelope, errorResponses } from '../../shared/docs/common.js';
import { z } from '../../shared/docs/zod.js';
import { collectionsQuery, staffReportQuery } from './routes.js';

registry.registerPath({
  method: 'get',
  path: '/dashboard',
  tags: ['Reports'],
  operationId: 'reports_dashboard',
  security: [{ bearerAuth: [] }],
  summary: 'Owner dashboard metrics (collections, dues, pending QR, active students)',
  responses: { 200: envelope(z.record(z.any()), 'Dashboard'), ...errorResponses([401, 403]) },
});

registry.registerPath({
  method: 'get',
  path: '/reports/collections',
  tags: ['Reports'],
  operationId: 'reports_collections',
  security: [{ bearerAuth: [] }],
  summary: 'Collections breakdown by source & day',
  request: { query: collectionsQuery },
  responses: { 200: envelope(z.record(z.any()), 'Collections'), ...errorResponses([401, 403]) },
});

registry.registerPath({
  method: 'get',
  path: '/reports/staff',
  tags: ['Reports'],
  operationId: 'reports_staff',
  security: [{ bearerAuth: [] }],
  summary: 'Monthly staff attendance & late summary',
  request: { query: staffReportQuery },
  responses: { 200: envelope(z.record(z.any()), 'Staff report'), ...errorResponses([401, 403]) },
});

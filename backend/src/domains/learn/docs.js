import { registry } from '../../shared/docs/registry.js';
import { envelope, errorResponses } from '../../shared/docs/common.js';
import { z } from '../../shared/docs/zod.js';
import { listVideosQuery, patchVideoBody, videoIdParams } from './validation.js';

registry.registerPath({
  method: 'get',
  path: '/videos',
  tags: ['Learn'],
  operationId: 'learn_list_videos',
  security: [{ bearerAuth: [] }],
  summary: 'List synced YouTube videos & Shorts (pinned first)',
  request: { query: listVideosQuery },
  responses: {
    200: envelope(z.array(z.record(z.any())), 'Videos list'),
    ...errorResponses([401, 403]),
  },
});

registry.registerPath({
  method: 'patch',
  path: '/videos/{id}',
  tags: ['Learn'],
  operationId: 'learn_patch_video',
  security: [{ bearerAuth: [] }],
  summary: 'Pin, hide, or tag video topic (super_admin)',
  request: {
    params: videoIdParams,
    body: { content: { 'application/json': { schema: patchVideoBody } } },
  },
  responses: {
    200: envelope(z.record(z.any()), 'Video updated'),
    ...errorResponses([401, 403, 404, 422]),
  },
});

registry.registerPath({
  method: 'post',
  path: '/videos/sync',
  tags: ['Learn'],
  operationId: 'learn_sync_videos',
  security: [{ bearerAuth: [] }],
  summary: 'Trigger YouTube channel sync (super_admin)',
  responses: { 200: envelope(z.record(z.any()), 'Sync queued'), ...errorResponses([401, 403]) },
});

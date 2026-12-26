import { Router } from 'express';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { authorize } from '../../shared/middleware/authorize.js';
import { validate } from '../../shared/middleware/validate.js';
import { learnController } from './controller.js';
import { listVideosQuery, patchVideoBody, playlistIdParams, videoIdParams } from './validation.js';

export function createLearnRouter(controller = learnController) {
  const router = Router();

  router.get(
    '/',
    authenticate,
    authorize('super_admin', 'admin', 'therapist', 'parent', 'guest'),
    validate({ query: listVideosQuery }),
    controller.list
  );

  router.get(
    '/playlists',
    authenticate,
    authorize('super_admin', 'admin', 'therapist', 'parent', 'guest'),
    controller.listPlaylists
  );

  router.get(
    '/playlists/:playlistId',
    authenticate,
    authorize('super_admin', 'admin', 'therapist', 'parent', 'guest'),
    validate({ params: playlistIdParams }),
    controller.listPlaylistVideos
  );

  router.patch(
    '/:id',
    authenticate,
    authorize('super_admin'),
    validate({ params: videoIdParams, body: patchVideoBody }),
    controller.patch
  );

  router.post('/sync', authenticate, authorize('super_admin'), controller.sync);

  return router;
}

export default createLearnRouter();

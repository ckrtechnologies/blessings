import { respond } from '../../shared/http/respond.js';
import { learnService } from './service.js';

export function createLearnController(service = learnService) {
  return {
    async list(req, res) {
      const { items, meta } = await service.listVideos({
        queryParams: req.validated.query,
        user: req.user,
      });
      return respond.ok(res, items, meta);
    },

    async listPlaylists(req, res) {
      return respond.ok(res, await service.listPlaylists());
    },

    async listPlaylistVideos(req, res) {
      return respond.ok(res, await service.listPlaylistVideos(req.validated.params.playlistId));
    },

    async patch(req, res) {
      return respond.ok(res, await service.updateVideo(req.validated.params.id, req.validated.body));
    },

    async sync(req, res) {
      return respond.ok(res, await service.triggerSync(req.user));
    },
  };
}

export const learnController = createLearnController();

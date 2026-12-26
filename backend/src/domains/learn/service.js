import { NotFound } from '../../shared/errors/index.js';
import { learnRepository } from './repository.js';
import {
  fetchYouTubeChannelVideos,
  fetchYouTubePlaylistVideos,
  fetchYouTubePlaylists,
} from './youtubeClient.js';

export function createLearnService(repo = learnRepository) {
  return {
    async listVideos({ queryParams, user }) {
      const page = Math.max(1, Number(queryParams.page || 1));
      const limit = Math.min(500, Math.max(1, Number(queryParams.limit || 20)));
      const offset = (page - 1) * limit;
      const includeHidden = user.role === 'super_admin' && Boolean(queryParams.all);
      const { items, total } = await repo.listVideos({
        topic: queryParams.topic,
        q: queryParams.q,
        isShort: queryParams.isShort,
        includeHidden,
        limit,
        offset,
      });
      return {
        items,
        meta: { page, limit, total, hasNext: offset + limit < total },
      };
    },

    async listPlaylists() {
      return fetchYouTubePlaylists();
    },

    async listPlaylistVideos(playlistId) {
      return fetchYouTubePlaylistVideos(playlistId);
    },

    async updateVideo(id, input) {
      const updated = await repo.updateVideo(id, input);
      if (!updated) {
        throw new NotFound('NOT_FOUND', 'Video not found');
      }
      return updated;
    },

    async triggerSync() {
      const { channelId, channelTitle, videos } = await fetchYouTubeChannelVideos();
      const synced = await repo.upsertVideos(videos);
      return { synced, channelId, channelTitle };
    },
  };
}

export const learnService = createLearnService();

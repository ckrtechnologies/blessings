import { NotFound } from '../../shared/errors/index.js';
import { parsePagination } from '../../shared/http/paginate.js';
import { learnRepository } from './repository.js';
import { fetchYouTubeChannelVideos } from './youtubeClient.js';

export function createLearnService(repo = learnRepository) {
  return {
    async listVideos({ queryParams, user }) {
      const { limit, offset, toMeta } = parsePagination(queryParams);
      const includeHidden = user.role === 'super_admin' && Boolean(queryParams.all);
      const { items, total } = await repo.listVideos({
        topic: queryParams.topic,
        q: queryParams.q,
        isShort: queryParams.isShort,
        includeHidden,
        limit,
        offset,
      });
      return { items, meta: toMeta(total) };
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

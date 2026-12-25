import { query } from '../../shared/db/query.js';
import { mapRow, mapRows } from '../../shared/db/mapRow.js';

export function createLearnRepository(db = null) {
  return {
    async listVideos({ topic, q, isShort, includeHidden, limit, offset }) {
      const params = [];
      const conds = [];

      if (!includeHidden) {
        conds.push(`hidden = false`);
      }
      if (topic) {
        params.push(topic);
        conds.push(`topic = $${params.length}`);
      }
      if (isShort !== undefined) {
        params.push(isShort === 'true');
        conds.push(`is_short = $${params.length}`);
      }
      if (q) {
        params.push(`%${q}%`);
        conds.push(`(title ILIKE $${params.length} OR description ILIKE $${params.length})`);
      }

      const where = conds.length > 0 ? `WHERE ${conds.join(' AND ')}` : '';
      const countRes = await query(db, `SELECT COUNT(*)::int AS total FROM videos ${where}`, params);
      const total = countRes.rows[0]?.total || 0;

      params.push(limit, offset);
      const { rows } = await query(
        db,
        `SELECT id, youtube_id, title, description, thumbnail_url, duration_sec,
                is_short, published_at, topic, pinned, hidden, synced_at
         FROM videos
         ${where}
         ORDER BY pinned DESC, published_at DESC
         LIMIT $${params.length - 1} OFFSET $${params.length}`,
        params
      );

      return { items: mapRows(rows), total };
    },

    async updateVideo(id, { topic, pinned, hidden }) {
      const { rows } = await query(
        db,
        `UPDATE videos
         SET topic = COALESCE($2, topic),
             pinned = COALESCE($3, pinned),
             hidden = COALESCE($4, hidden)
         WHERE id = $1
         RETURNING id, youtube_id, title, topic, pinned, hidden`,
        [id, topic ?? null, pinned ?? null, hidden ?? null]
      );
      return mapRow(rows[0] || null);
    },

    async upsertVideos(videos) {
      let count = 0;
      for (const v of videos) {
        await query(
          db,
          `INSERT INTO videos
             (youtube_id, title, description, thumbnail_url, duration_sec, is_short, published_at, synced_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7::timestamptz, NOW())
           ON CONFLICT (youtube_id) DO UPDATE
             SET title = EXCLUDED.title,
                 description = EXCLUDED.description,
                 thumbnail_url = EXCLUDED.thumbnail_url,
                 duration_sec = EXCLUDED.duration_sec,
                 is_short = EXCLUDED.is_short,
                 published_at = EXCLUDED.published_at,
                 synced_at = NOW()`,
          [
            v.youtubeId,
            v.title,
            v.description,
            v.thumbnailUrl,
            v.durationSec,
            v.isShort,
            v.publishedAt,
          ]
        );
        count += 1;
      }
      return count;
    },
  };
}

export const learnRepository = createLearnRepository();

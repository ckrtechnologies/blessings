import { query } from '../../shared/db/query.js';
import { mapRow } from '../../shared/db/mapRow.js';

export function createWebhooksRepository(db = null) {
  return {
    async findEvent(provider, eventId, tx = db) {
      const { rows } = await query(
        tx,
        `SELECT id, processed_at FROM webhook_events WHERE provider = $1 AND event_id = $2 LIMIT 1`,
        [provider, eventId]
      );
      return mapRow(rows[0] || null);
    },

    async insertEvent(tx, { provider, eventId, type, payload }) {
      const { rows } = await query(
        tx || db,
        `INSERT INTO webhook_events (provider, event_id, type, payload)
         VALUES ($1, $2, $3, $4::jsonb)
         RETURNING id`,
        [provider, eventId, type, JSON.stringify(payload)]
      );
      return mapRow(rows[0]);
    },

    async markProcessed(tx, id, error = null) {
      await query(
        tx || db,
        `UPDATE webhook_events SET processed_at = NOW(), error = $2 WHERE id = $1`,
        [id, error]
      );
    },
  };
}

export const webhooksRepository = createWebhooksRepository();

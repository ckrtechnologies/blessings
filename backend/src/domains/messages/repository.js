import { query } from '../../shared/db/query.js';
import { mapRow, mapRows } from '../../shared/db/mapRow.js';

export function createMessagesRepository(db = null) {
  return {
    async listMyConversations(myUserId) {
      const { rows } = await query(
        db,
        `WITH paired AS (
           SELECT
             CASE WHEN sender_id = $1 THEN receiver_id ELSE sender_id END AS peer_id,
             body,
             created_at,
             sender_id,
             read_at
           FROM messages
           WHERE sender_id = $1 OR receiver_id = $1
         ),
         latest AS (
           SELECT DISTINCT ON (peer_id)
             peer_id,
             body AS last_message,
             created_at AS last_message_at
           FROM paired
           ORDER BY peer_id, created_at DESC
         ),
         unread AS (
           SELECT peer_id, COUNT(*)::int AS unread_count
           FROM paired
           WHERE sender_id <> $1 AND read_at IS NULL
           GROUP BY peer_id
         )
         SELECT u.id, u.name, u.role, u.speciality, u.avatar_url,
                l.last_message, l.last_message_at,
                COALESCE(un.unread_count, 0)::int AS unread_count,
                (COALESCE(un.unread_count, 0) > 0) AS has_unread
         FROM latest l
         JOIN users u ON u.id = l.peer_id
         LEFT JOIN unread un ON un.peer_id = l.peer_id
         ORDER BY l.last_message_at DESC`,
        [myUserId]
      );
      return mapRows(rows);
    },

    async listThread(myUserId, peerId) {
      const { rows } = await query(
        db,
        `SELECT m.id, m.sender_id, m.receiver_id, m.body, m.read_at, m.created_at,
                s.name AS sender_name, r.name AS receiver_name
         FROM messages m
         JOIN users s ON s.id = m.sender_id
         JOIN users r ON r.id = m.receiver_id
         WHERE (m.sender_id = $1 AND m.receiver_id = $2)
            OR (m.sender_id = $2 AND m.receiver_id = $1)
         ORDER BY m.created_at ASC`,
        [myUserId, peerId]
      );
      return mapRows(rows);
    },

    async markThreadRead(myUserId, peerId) {
      await query(
        db,
        `UPDATE messages
         SET read_at = NOW()
         WHERE sender_id = $2 AND receiver_id = $1 AND read_at IS NULL`,
        [myUserId, peerId]
      );
    },

    async insertMessage({ senderId, receiverId, body }) {
      const { rows } = await query(
        db,
        `INSERT INTO messages (sender_id, receiver_id, body)
         VALUES ($1, $2, $3)
         RETURNING id, sender_id, receiver_id, body, read_at, created_at`,
        [senderId, receiverId, body]
      );
      return mapRow(rows[0]);
    },

    async findUserById(userId) {
      const { rows } = await query(
        db,
        `SELECT id, name, role, status, avatar_url FROM users WHERE id = $1 LIMIT 1`,
        [userId]
      );
      return mapRow(rows[0] || null);
    },

    async listSystemMonitorPairs() {
      const { rows } = await query(
        db,
        `WITH pairs AS (
           SELECT
             LEAST(sender_id, receiver_id) AS u1,
             GREATEST(sender_id, receiver_id) AS u2,
             body,
             created_at
           FROM messages
         ),
         agg AS (
           SELECT
             u1,
             u2,
             COUNT(*)::int AS message_count,
             MAX(created_at) AS last_message_at
           FROM pairs
           GROUP BY u1, u2
         ),
         latest AS (
           SELECT DISTINCT ON (u1, u2)
             u1, u2, body AS last_message
           FROM pairs
           ORDER BY u1, u2, created_at DESC
         )
         SELECT
           CONCAT(a.u1, ':', a.u2) AS id,
           a.u1 AS user1_id, u1u.name AS user1_name, u1u.role AS user1_role, u1u.avatar_url AS user1_avatar,
           a.u2 AS user2_id, u2u.name AS user2_name, u2u.role AS user2_role, u2u.avatar_url AS user2_avatar,
           l.last_message,
           a.last_message_at,
           a.message_count
         FROM agg a
         JOIN latest l ON l.u1 = a.u1 AND l.u2 = a.u2
         JOIN users u1u ON u1u.id = a.u1
         JOIN users u2u ON u2u.id = a.u2
         ORDER BY a.last_message_at DESC`
      );
      return mapRows(rows);
    },

    async listMonitorHistory({ user1Id, user2Id, from, to }) {
      const params = [user1Id, user2Id];
      const conds = [
        `((m.sender_id = $1 AND m.receiver_id = $2) OR (m.sender_id = $2 AND m.receiver_id = $1))`,
      ];
      if (from) {
        params.push(from);
        conds.push(`(m.created_at AT TIME ZONE 'Asia/Kolkata')::date >= $${params.length}::date`);
      }
      if (to) {
        params.push(to);
        conds.push(`(m.created_at AT TIME ZONE 'Asia/Kolkata')::date <= $${params.length}::date`);
      }
      const { rows } = await query(
        db,
        `SELECT m.id, m.sender_id, m.receiver_id, m.body, m.read_at, m.created_at,
                s.name AS sender_name, s.role AS sender_role,
                r.name AS receiver_name, r.role AS receiver_role
         FROM messages m
         JOIN users s ON s.id = m.sender_id
         JOIN users r ON r.id = m.receiver_id
         WHERE ${conds.join(' AND ')}
         ORDER BY m.created_at ASC`,
        params
      );
      return mapRows(rows);
    },

    async listDeviceTokensForUser(userId) {
      const { rows } = await query(
        db,
        `SELECT fcm_token, platform, app FROM device_tokens WHERE user_id = $1`,
        [userId]
      );
      return mapRows(rows);
    },

    async upsertDeviceToken({ userId, fcmToken, platform, app }) {
      const { rows } = await query(
        db,
        `INSERT INTO device_tokens (user_id, fcm_token, platform, app, updated_at)
         VALUES ($1, $2, $3, $4, NOW())
         ON CONFLICT (fcm_token) DO UPDATE
           SET user_id = EXCLUDED.user_id,
               platform = EXCLUDED.platform,
               app = EXCLUDED.app,
               updated_at = NOW()
         RETURNING id, user_id, platform, app, updated_at`,
        [userId, fcmToken, platform, app]
      );
      return mapRow(rows[0]);
    },

    async deleteDeviceTokens(tokens) {
      if (!tokens?.length) return;
      await query(db, `DELETE FROM device_tokens WHERE fcm_token = ANY($1::text[])`, [tokens]);
    },

    async listContacts(myUserId) {
      const { rows } = await query(
        db,
        `SELECT id, name, role, speciality, mobile, avatar_url
         FROM users
         WHERE id <> $1 AND status = 'active'
         ORDER BY name ASC`,
        [myUserId]
      );
      return mapRows(rows);
    },
  };
}

export const messagesRepository = createMessagesRepository();

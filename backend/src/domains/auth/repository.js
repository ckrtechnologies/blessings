import { query } from '../../shared/db/query.js';

export function createAuthRepository(db = null) {
  return {
    async findUserByMobile(mobile) {
      const { rows } = await query(
        db,
        `SELECT id, name, mobile, email, role, admin_access, password_hash, status,
                speciality, shift, emp_code, avatar_url, failed_logins, locked_until
         FROM users
         WHERE mobile = $1
         LIMIT 1`,
        [mobile]
      );
      return rows[0] || null;
    },

    async findUserById(id) {
      const { rows } = await query(
        db,
        `SELECT id, name, mobile, email, role, admin_access, password_hash, status,
                speciality, shift, emp_code, avatar_url
         FROM users
         WHERE id = $1
         LIMIT 1`,
        [id]
      );
      return rows[0] || null;
    },

    async updateProfile(userId, { name, email, avatarUrl }) {
      const sets = [];
      const params = [userId];
      if (name !== undefined) {
        params.push(name);
        sets.push(`name = $${params.length}`);
      }
      if (email !== undefined) {
        params.push(email || null);
        sets.push(`email = $${params.length}`);
      }
      if (avatarUrl !== undefined) {
        params.push(avatarUrl || null);
        sets.push(`avatar_url = $${params.length}`);
      }
      if (sets.length === 0) return this.findUserById(userId);
      const { rows } = await query(
        db,
        `UPDATE users
         SET ${sets.join(', ')}, updated_at = NOW()
         WHERE id = $1
         RETURNING id, name, mobile, email, role, admin_access, status,
                   speciality, shift, emp_code, avatar_url`,
        params
      );
      return rows[0] || null;
    },

    async recordFailedLogin(userId, failedLogins, lockedUntil) {
      await query(
        db,
        `UPDATE users
         SET failed_logins = $2, locked_until = $3, updated_at = NOW()
         WHERE id = $1`,
        [userId, failedLogins, lockedUntil]
      );
    },

    async resetLoginAttempts(userId) {
      await query(
        db,
        `UPDATE users
         SET failed_logins = 0, locked_until = NULL, last_login_at = NOW(), updated_at = NOW()
         WHERE id = $1`,
        [userId]
      );
    },

    async updatePasswordHash(userId, passwordHash) {
      await query(
        db,
        `UPDATE users
         SET password_hash = $2, must_change_password = false, updated_at = NOW()
         WHERE id = $1`,
        [userId, passwordHash]
      );
    },

    async upsertGuestUser(ado) {
      const { rows } = await query(
        db,
        `INSERT INTO guest_users (code, name, mobile)
         VALUES ('GST-' || LPAD(nextval('guest_code_seq')::text, 4, '0'), $1, $2)
         ON CONFLICT (mobile) DO UPDATE
           SET name = EXCLUDED.name, last_active_at = NOW()
         RETURNING id, code, name, mobile, joined_date, last_active_at, created_at`,
        [ado.name, ado.mobile]
      );
      return rows[0];
    },

    async createSession(ado) {
      const { rows } = await query(
        db,
        `INSERT INTO refresh_tokens (user_id, token_hash, family_id, expires_at, user_agent)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, family_id`,
        [ado.user_id, ado.token_hash, ado.family_id, ado.expires_at, ado.user_agent]
      );
      return rows[0];
    },

    async findActiveSession(userId, tokenHash) {
      const { rows } = await query(
        db,
        `SELECT id, user_id, family_id, expires_at, revoked_at
         FROM refresh_tokens
         WHERE user_id = $1 AND token_hash = $2 AND revoked_at IS NULL AND expires_at > NOW()
         LIMIT 1`,
        [userId, tokenHash]
      );
      return rows[0] || null;
    },

    async revokeSession(sessionId) {
      await query(db, `UPDATE refresh_tokens SET revoked_at = NOW() WHERE id = $1`, [sessionId]);
    },

    async revokeSessionByHash(userId, tokenHash) {
      await query(
        db,
        `UPDATE refresh_tokens
         SET revoked_at = NOW()
         WHERE user_id = $1 AND token_hash = $2 AND revoked_at IS NULL`,
        [userId, tokenHash]
      );
    },
  };
}

export const authRepository = createAuthRepository();

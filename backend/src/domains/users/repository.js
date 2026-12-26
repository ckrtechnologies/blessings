import { query } from '../../shared/db/query.js';
import { mapRow, mapRows } from '../../shared/db/mapRow.js';

export function createUsersRepository(db = null) {
  return {
    async listUsers({ role }) {
      const params = [];
      let where = '';
      if (role) {
        params.push(role);
        where = 'WHERE role = $1';
      }
      const { rows } = await query(
        db,
        `SELECT id, name, mobile, email, role, admin_access, status, speciality, shift, emp_code,
                avatar_url, employment_meta, last_login_at, created_at
         FROM users
         ${where}
         ORDER BY created_at DESC`,
        params
      );
      return mapRows(rows);
    },

    async findById(id) {
      const { rows } = await query(
        db,
        `SELECT id, name, mobile, email, role, admin_access, status, speciality, shift, emp_code,
                avatar_url, employment_meta, last_login_at, created_at
         FROM users
         WHERE id = $1
         LIMIT 1`,
        [id]
      );
      return mapRow(rows[0] || null);
    },

    async createUser(ado) {
      const { rows } = await query(
        db,
        `INSERT INTO users (name, mobile, email, role, admin_access, speciality, shift, emp_code, avatar_url, employment_meta, password_hash, must_change_password)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11, false)
         RETURNING id, name, mobile, email, role, admin_access, status, speciality, shift, emp_code, avatar_url, employment_meta, created_at`,
        [
          ado.name,
          ado.mobile,
          ado.email,
          ado.role,
          ado.admin_access,
          ado.speciality,
          ado.shift,
          ado.emp_code,
          ado.avatar_url ?? null,
          JSON.stringify(ado.employment_meta || {}),
          ado.password_hash,
        ]
      );
      return mapRow(rows[0]);
    },

    async updateUser(id, ado) {
      const { rows } = await query(
        db,
        `UPDATE users
         SET name = COALESCE($2, name),
             mobile = COALESCE($11, mobile),
             email = CASE WHEN $3::text IS NOT NULL THEN $3 ELSE email END,
             admin_access = CASE WHEN $4::text IS NOT NULL THEN $4::admin_access ELSE admin_access END,
             status = COALESCE($5::user_status, status),
             speciality = CASE WHEN $6::text IS NOT NULL THEN $6 ELSE speciality END,
             shift = CASE WHEN $7::text IS NOT NULL THEN $7 ELSE shift END,
             emp_code = CASE WHEN $8::text IS NOT NULL THEN $8 ELSE emp_code END,
             avatar_url = CASE WHEN $9::text IS NOT NULL THEN $9 ELSE avatar_url END,
             employment_meta = CASE WHEN $10::jsonb IS NOT NULL THEN $10::jsonb ELSE employment_meta END,
             updated_at = NOW()
         WHERE id = $1
         RETURNING id, name, mobile, email, role, admin_access, status, speciality, shift, emp_code, avatar_url, employment_meta, updated_at`,
        [
          id,
          ado.name,
          ado.email,
          ado.admin_access,
          ado.status,
          ado.speciality,
          ado.shift,
          ado.emp_code ?? null,
          ado.avatar_url ?? null,
          ado.employment_meta ? JSON.stringify(ado.employment_meta) : null,
          ado.mobile ?? null,
        ]
      );
      return mapRow(rows[0] || null);
    },

    async updatePasswordHash(id, passwordHash) {
      const { rows } = await query(
        db,
        `UPDATE users
         SET password_hash = $2, failed_logins = 0, locked_until = NULL, updated_at = NOW()
         WHERE id = $1
         RETURNING id`,
        [id, passwordHash]
      );
      return rows[0] || null;
    },

    async listGuestUsers() {
      const { rows } = await query(
        db,
        `SELECT id, code, name, mobile, joined_date, last_active_at, created_at
         FROM guest_users
         ORDER BY created_at DESC`
      );
      return mapRows(rows);
    },
  };
}

export const usersRepository = createUsersRepository();

import { query } from '../../shared/db/query.js';
import { mapRow, mapRows } from '../../shared/db/mapRow.js';

export function createSettingsRepository(db = null) {
  return {
    async getSettings() {
      const { rows } = await query(db, `SELECT key, value, updated_at FROM settings ORDER BY key ASC`);
      return mapRows(rows);
    },

    async upsertSetting(key, value, updatedBy) {
      const { rows } = await query(
        db,
        `INSERT INTO settings (key, value, updated_by, updated_at)
         VALUES ($1, $2::jsonb, $3, NOW())
         ON CONFLICT (key) DO UPDATE
           SET value = EXCLUDED.value,
               updated_by = EXCLUDED.updated_by,
               updated_at = NOW()
         RETURNING key, value, updated_at`,
        [key, JSON.stringify(value), updatedBy || null]
      );
      return mapRow(rows[0]);
    },

    async getAvailability() {
      const { rows } = await query(
        db,
        `SELECT id, kind, weekday, start_at
         FROM owner_availability
         ORDER BY kind, weekday, start_at`
      );
      return mapRows(rows);
    },

    async replaceAvailability(kind, slotADOs) {
      await query(db, `DELETE FROM owner_availability WHERE kind = $1`, [kind]);
      const inserted = [];
      for (const ado of slotADOs) {
        const { rows } = await query(
          db,
          `INSERT INTO owner_availability (kind, weekday, start_at)
           VALUES ($1, $2, $3)
           RETURNING id, kind, weekday, start_at`,
          [ado.kind, ado.weekday, ado.start_at]
        );
        inserted.push(mapRow(rows[0]));
      }
      return inserted;
    },

    async listHolidays() {
      const { rows } = await query(
        db,
        `SELECT id, code, name, holiday_date, category, applies_to, note, created_at
         FROM holidays
         ORDER BY holiday_date ASC`
      );
      return mapRows(rows);
    },

    async createHoliday(ado) {
      const { rows } = await query(
        db,
        `INSERT INTO holidays (code, name, holiday_date, category, applies_to, note)
         VALUES ('HOL-' || LPAD(nextval('holiday_code_seq')::text, 3, '0'), $1, $2, $3, $4, $5)
         RETURNING id, code, name, holiday_date, category, applies_to, note, created_at`,
        [ado.name, ado.holiday_date, ado.category, ado.applies_to, ado.note]
      );
      return mapRow(rows[0]);
    },

    async deleteHoliday(id) {
      const { rows } = await query(db, `DELETE FROM holidays WHERE id = $1 RETURNING id`, [id]);
      return rows[0] || null;
    },

    async listRooms() {
      const { rows } = await query(
        db,
        `SELECT id, name, floor, room_type, capacity, active, created_at
         FROM rooms
         ORDER BY name ASC`
      );
      return mapRows(rows);
    },

    async createRoom(ado) {
      const { rows } = await query(
        db,
        `INSERT INTO rooms (name, floor, room_type, capacity)
         VALUES ($1, $2, $3, $4)
         RETURNING id, name, floor, room_type, capacity, active, created_at`,
        [ado.name, ado.floor, ado.room_type, ado.capacity]
      );
      return mapRow(rows[0]);
    },

    async updateRoom(id, ado) {
      const { rows } = await query(
        db,
        `UPDATE rooms
         SET name = COALESCE($2, name),
             floor = COALESCE($3, floor),
             room_type = COALESCE($4, room_type),
             capacity = COALESCE($5, capacity),
             active = COALESCE($6, active)
         WHERE id = $1
         RETURNING id, name, floor, room_type, capacity, active, created_at`,
        [
          id,
          ado.name ?? null,
          ado.floor ?? null,
          ado.room_type ?? null,
          ado.capacity ?? null,
          ado.active ?? null,
        ]
      );
      return mapRow(rows[0] || null);
    },

    async listTherapyTypes() {
      const { rows } = await query(
        db,
        `SELECT id, name, short, active, created_at
         FROM therapy_types
         ORDER BY name ASC`
      );
      return mapRows(rows);
    },

    async createTherapyType(ado) {
      const { rows } = await query(
        db,
        `INSERT INTO therapy_types (name, short)
         VALUES ($1, $2)
         RETURNING id, name, short, active, created_at`,
        [ado.name, ado.short]
      );
      return mapRow(rows[0]);
    },

    async updateTherapyType(id, ado) {
      const { rows } = await query(
        db,
        `UPDATE therapy_types
         SET name = COALESCE($2, name),
             short = COALESCE($3, short),
             active = COALESCE($4, active)
         WHERE id = $1
         RETURNING id, name, short, active, created_at`,
        [id, ado.name ?? null, ado.short ?? null, ado.active ?? null]
      );
      return mapRow(rows[0] || null);
    },
  };
}

export const settingsRepository = createSettingsRepository();

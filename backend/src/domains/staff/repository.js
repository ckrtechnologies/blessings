import { query } from '../../shared/db/query.js';
import { mapRow, mapRows } from '../../shared/db/mapRow.js';

export function createStaffRepository(db = null) {
  return {
    async findPunchForDay(userId, day) {
      const { rows } = await query(
        db,
        `SELECT id, user_id, day, check_in_at, check_out_at, late
         FROM staff_attendance
         WHERE user_id = $1 AND day = $2::date
         LIMIT 1`,
        [userId, day]
      );
      return mapRow(rows[0] || null);
    },

    async insertCheckIn({ userId, day, checkInAt, late }) {
      const { rows } = await query(
        db,
        `INSERT INTO staff_attendance (user_id, day, check_in_at, late)
         VALUES ($1, $2::date, $3::timestamptz, $4)
         RETURNING id, user_id, day, check_in_at, check_out_at, late`,
        [userId, day, checkInAt, late]
      );
      return mapRow(rows[0]);
    },

    async setCheckOut(id, checkOutAt) {
      const { rows } = await query(
        db,
        `UPDATE staff_attendance
         SET check_out_at = $2::timestamptz
         WHERE id = $1
         RETURNING id, user_id, day, check_in_at, check_out_at, late`,
        [id, checkOutAt]
      );
      return mapRow(rows[0]);
    },

    async listMyAttendance(userId, monthPrefix) {
      const { rows } = await query(
        db,
        `SELECT id, day, check_in_at, check_out_at, late
         FROM staff_attendance
         WHERE user_id = $1 AND to_char(day, 'YYYY-MM') = $2
         ORDER BY day DESC`,
        [userId, monthPrefix]
      );
      return mapRows(rows);
    },

    async getStaffBoard(day) {
      const { rows } = await query(
        db,
        `SELECT u.id AS user_id, u.name, u.role, u.speciality, u.shift,
                sa.check_in_at, sa.check_out_at, sa.late
         FROM users u
         LEFT JOIN staff_attendance sa ON sa.user_id = u.id AND sa.day = $1::date
         WHERE u.role IN ('therapist', 'front_desk') AND u.status = 'active'
         ORDER BY u.role ASC, u.name ASC`,
        [day]
      );
      return mapRows(rows);
    },

    async listLeaveTypes() {
      const { rows } = await query(
        db,
        `SELECT id, name, days_per_year, notice_days, carry_forward_days, half_day_allowed, rule_note, active
         FROM leave_types
         ORDER BY name ASC`
      );
      return mapRows(rows);
    },

    async upsertLeaveTypes(types) {
      const saved = [];
      for (const t of types) {
        const { rows } = await query(
          db,
          `INSERT INTO leave_types (id, name, days_per_year, notice_days, carry_forward_days, half_day_allowed, rule_note, active)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           ON CONFLICT (id) DO UPDATE SET
             name = EXCLUDED.name,
             days_per_year = EXCLUDED.days_per_year,
             notice_days = EXCLUDED.notice_days,
             carry_forward_days = EXCLUDED.carry_forward_days,
             half_day_allowed = EXCLUDED.half_day_allowed,
             rule_note = EXCLUDED.rule_note,
             active = EXCLUDED.active
           RETURNING id, name, days_per_year, notice_days, carry_forward_days, half_day_allowed, rule_note, active`,
          [
            t.id,
            t.name,
            t.daysPerYear,
            t.noticeDays,
            t.carryForwardDays,
            t.halfDayAllowed,
            t.ruleNote || null,
            t.active,
          ]
        );
        saved.push(mapRow(rows[0]));
      }
      return saved;
    },

    async listUserLeaveRequests(userId) {
      const { rows } = await query(
        db,
        `SELECT lr.id, lr.code, lr.leave_type_id, lt.name AS leave_type_name,
                lr.from_date, lr.to_date, lr.days, lr.reason, lr.status, lr.decision_note, lr.created_at
         FROM leave_requests lr
         JOIN leave_types lt ON lt.id = lr.leave_type_id
         WHERE lr.user_id = $1
         ORDER BY lr.created_at DESC`,
        [userId]
      );
      return mapRows(rows);
    },

    async listAllLeaveRequests(status) {
      const params = [];
      let where = '';
      if (status) {
        params.push(status);
        where = `WHERE lr.status = $1::leave_status`;
      }
      const { rows } = await query(
        db,
        `SELECT lr.id, lr.code, lr.user_id, u.name AS staff_name, u.role,
                lr.leave_type_id, lt.name AS leave_type_name,
                lr.from_date, lr.to_date, lr.days, lr.reason, lr.status, lr.decision_note, lr.created_at
         FROM leave_requests lr
         JOIN users u ON u.id = lr.user_id
         JOIN leave_types lt ON lt.id = lr.leave_type_id
         ${where}
         ORDER BY lr.created_at DESC`,
        params
      );
      return mapRows(rows);
    },

    async insertLeaveRequest(ado) {
      const { rows } = await query(
        db,
        `INSERT INTO leave_requests (code, user_id, leave_type_id, from_date, to_date, days, reason, status)
         VALUES ('LV-' || LPAD((SELECT COUNT(*) + 1 FROM leave_requests)::text, 3, '0'),
                 $1, $2, $3::date, $4::date, $5, $6, $7::leave_status)
         RETURNING id, code, user_id, leave_type_id, from_date, to_date, days, reason, status, created_at`,
        [ado.user_id, ado.leave_type_id, ado.from_date, ado.to_date, ado.days, ado.reason, ado.status]
      );
      return mapRow(rows[0]);
    },

    async findLeaveById(id) {
      const { rows } = await query(
        db,
        `SELECT id, code, user_id, leave_type_id, from_date, to_date, days, status
         FROM leave_requests
         WHERE id = $1
         LIMIT 1`,
        [id]
      );
      return mapRow(rows[0] || null);
    },

    async decideLeaveRequest(id, { status, decisionNote, decidedBy }) {
      const { rows } = await query(
        db,
        `UPDATE leave_requests
         SET status = $2::leave_status, decision_note = $3, decided_by = $4, decided_at = NOW()
         WHERE id = $1
         RETURNING id, code, status, decision_note, decided_at`,
        [id, status, decisionNote || null, decidedBy]
      );
      return mapRow(rows[0] || null);
    },
  };
}

export const staffRepository = createStaffRepository();

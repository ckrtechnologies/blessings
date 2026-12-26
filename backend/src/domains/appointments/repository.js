import { query } from '../../shared/db/query.js';
import { mapRow, mapRows } from '../../shared/db/mapRow.js';

export function createAppointmentsRepository(db = null) {
  return {
    async isDateBlockedOrHoliday(dateStr) {
      const blocked = await query(db, `SELECT day FROM owner_blocked_dates WHERE day = $1 LIMIT 1`, [dateStr]);
      if (blocked.rows.length > 0) return true;
      const holiday = await query(db, `SELECT id FROM holidays WHERE holiday_date = $1 LIMIT 1`, [dateStr]);
      return holiday.rows.length > 0;
    },

    async getAvailabilityForDay(kind, weekday) {
      const { rows } = await query(
        db,
        `SELECT start_at
         FROM owner_availability
         WHERE kind = $1 AND weekday = $2
         ORDER BY start_at ASC`,
        [kind, weekday]
      );
      return rows.map((r) => String(r.start_at).slice(0, 5));
    },

    async getBookedStartsForDate(dateStr) {
      const { rows } = await query(
        db,
        `SELECT starts_at
         FROM owner_appointments
         WHERE (starts_at AT TIME ZONE 'Asia/Kolkata')::date = $1::date
           AND status <> 'cancelled'`,
        [dateStr]
      );
      return rows.map((r) => new Date(r.starts_at).toISOString());
    },

    async findSlotConflict(startsAt, tx = db) {
      const { rows } = await query(
        tx,
        `SELECT id FROM owner_appointments
         WHERE starts_at = $1::timestamptz AND status <> 'cancelled'
         LIMIT 1`,
        [startsAt]
      );
      return rows[0] || null;
    },

    async insertAppointment(tx, ado) {
      const { rows } = await query(
        tx || db,
        `INSERT INTO owner_appointments
           (code, kind, enquiry_id, student_id, starts_at, minutes, status, note, booked_by)
         VALUES
           ('OA-' || LPAD(nextval('appt_code_seq')::text, 3, '0'),
            $1, $2, $3, $4::timestamptz, $5, $6::appt_status, $7, $8)
         RETURNING id, code, kind, enquiry_id, student_id, starts_at, minutes, status, note, booked_by, created_at`,
        [ado.kind, ado.enquiry_id, ado.student_id, ado.starts_at, ado.minutes, ado.status, ado.note, ado.booked_by]
      );
      return mapRow(rows[0]);
    },

    async listAppointments({ from, to, kind, studentId }) {
      const params = [];
      const conds = [];

      if (from) {
        params.push(from);
        conds.push(`(a.starts_at AT TIME ZONE 'Asia/Kolkata')::date >= $${params.length}::date`);
      }
      if (to) {
        params.push(to);
        conds.push(`(a.starts_at AT TIME ZONE 'Asia/Kolkata')::date <= $${params.length}::date`);
      }
      if (kind) {
        params.push(kind);
        conds.push(`a.kind = $${params.length}`);
      }
      if (studentId) {
        params.push(studentId);
        conds.push(`a.student_id = $${params.length}`);
      }

      const where = conds.length > 0 ? `WHERE ${conds.join(' AND ')}` : '';
      const { rows } = await query(
        db,
        `SELECT a.id, a.code, a.kind, a.enquiry_id, a.student_id, a.starts_at, a.minutes,
                a.status, a.note, a.booked_by, a.outcome_by, a.created_at,
                COALESCE(e.child_name, st.name) AS child_name,
                e.child_age,
                COALESCE(e.parent_name, pu.name) AS parent_name,
                COALESCE(e.mobile, pu.mobile) AS mobile,
                e.concern, e.intake_status
         FROM owner_appointments a
         LEFT JOIN enquiries e ON e.id = a.enquiry_id
         LEFT JOIN students st ON st.id = a.student_id
         LEFT JOIN users pu ON pu.id = st.parent_id
         ${where}
         ORDER BY a.starts_at ASC`,
        params
      );
      return mapRows(rows);
    },

    async findById(id) {
      const { rows } = await query(
        db,
        `SELECT id, code, kind, enquiry_id, student_id, starts_at, minutes, status, note, booked_by, outcome_by
         FROM owner_appointments
         WHERE id = $1
         LIMIT 1`,
        [id]
      );
      return mapRow(rows[0] || null);
    },

    async reschedule(id, startsAt, note) {
      const { rows } = await query(
        db,
        `UPDATE owner_appointments
         SET starts_at = $2::timestamptz,
             note = COALESCE($3, note),
             status = 'booked',
             updated_at = NOW()
         WHERE id = $1
         RETURNING id, code, kind, enquiry_id, student_id, starts_at, minutes, status, note, updated_at`,
        [id, startsAt, note ?? null]
      );
      return mapRow(rows[0] || null);
    },

    async updateStatus(id, status, outcomeBy, note) {
      const { rows } = await query(
        db,
        `UPDATE owner_appointments
         SET status = $2::appt_status,
             outcome_by = $3,
             note = COALESCE($4, note),
             updated_at = NOW()
         WHERE id = $1
         RETURNING id, code, kind, enquiry_id, student_id, starts_at, minutes, status, note, outcome_by, updated_at`,
        [id, status, outcomeBy, note ?? null]
      );
      return mapRow(rows[0] || null);
    },

    async deleteById(id) {
      const { rows } = await query(db, `DELETE FROM owner_appointments WHERE id = $1 RETURNING id`, [id]);
      return rows[0] || null;
    },
  };
}

export const appointmentsRepository = createAppointmentsRepository();

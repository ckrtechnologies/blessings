import { query } from '../../shared/db/query.js';
import { mapRow, mapRows } from '../../shared/db/mapRow.js';

export function createAttendanceRepository(db = null) {
  return {
    async getStaffPunchForDay(userId, day) {
      const { rows } = await query(
        db,
        `SELECT id, check_in_at, check_out_at, late
         FROM staff_attendance
         WHERE user_id = $1 AND day = $2::date
         LIMIT 1`,
        [userId, day]
      );
      return mapRow(rows[0] || null);
    },

    async getTherapistSessionsForDay(therapistId, dateStr, weekday) {
      const { rows } = await query(
        db,
        `SELECT t.id AS slot_id, t.start_at, t.end_at, t.room,
                s.id AS student_id, s.name AS student_name, s.admission_no, s.avatar_url,
                tt.name AS therapy_name,
                sa.id AS attendance_id, sa.mark, sa.hours,
                i.issues
         FROM timetable_slots t
         JOIN students s ON s.id = t.student_id
         JOIN enrolments e ON e.id = t.enrolment_id
         JOIN therapy_types tt ON tt.id = e.therapy_type_id
         LEFT JOIN session_attendance sa ON sa.slot_id = t.id AND sa.session_date = $2::date
         LEFT JOIN intakes i ON i.student_id = s.id
         WHERE t.therapist_id = $1
           AND t.weekday = $3
           AND t.valid_from <= $2::date
           AND (t.valid_to IS NULL OR t.valid_to >= $2::date)
         ORDER BY t.start_at ASC`,
        [therapistId, dateStr, weekday]
      );
      return mapRows(rows);
    },

    async getTherapistStudents(therapistId) {
      const { rows } = await query(
        db,
        `SELECT DISTINCT s.id, s.admission_no, s.name, s.avatar_url, s.dob, s.gender, s.hours_per_day, s.status,
                tt.name AS therapy_name, i.issues
         FROM enrolments e
         JOIN students s ON s.id = e.student_id
         JOIN therapy_types tt ON tt.id = e.therapy_type_id
         LEFT JOIN intakes i ON i.student_id = s.id
         WHERE e.therapist_id = $1 AND e.active = true AND s.status = 'active'
         ORDER BY s.name ASC`,
        [therapistId]
      );
      return mapRows(rows);
    },

    async getTherapistStudentDetail(therapistId, studentId) {
      const { rows } = await query(
        db,
        `SELECT s.id, s.admission_no, s.name, s.avatar_url, s.dob, s.gender, s.hours_per_day, s.status,
                tt.name AS therapy_name,
                i.diagnosis, i.issues, i.food_allergy_details, i.medicines
         FROM enrolments e
         JOIN students s ON s.id = e.student_id
         JOIN therapy_types tt ON tt.id = e.therapy_type_id
         LEFT JOIN intakes i ON i.student_id = s.id
         WHERE e.therapist_id = $1 AND e.student_id = $2 AND e.active = true
         LIMIT 1`,
        [therapistId, studentId]
      );
      return mapRow(rows[0] || null);
    },

    async findSlotForAttendance(slotId) {
      const { rows } = await query(
        db,
        `SELECT id, student_id, therapist_id
         FROM timetable_slots
         WHERE id = $1
         LIMIT 1`,
        [slotId]
      );
      return mapRow(rows[0] || null);
    },

    async insertAttendance(ado) {
      const { rows } = await query(
        db,
        `INSERT INTO session_attendance
           (slot_id, session_date, student_id, therapist_id, mark, hours, marked_by)
         VALUES ($1, $2::date, $3, $4, $5::session_mark, $6, $7)
         ON CONFLICT (slot_id, session_date) DO UPDATE SET
           mark = EXCLUDED.mark,
           hours = EXCLUDED.hours,
           marked_by = EXCLUDED.marked_by,
           marked_at = NOW()
         RETURNING id, slot_id, session_date, student_id, therapist_id, mark, hours, marked_by, marked_at`,
        [ado.slot_id, ado.session_date, ado.student_id, ado.therapist_id, ado.mark, ado.hours, ado.marked_by]
      );
      return mapRow(rows[0]);
    },

    async findAttendanceById(id) {
      const { rows } = await query(
        db,
        `SELECT id, slot_id, session_date, student_id, therapist_id, mark, hours, marked_by
         FROM session_attendance
         WHERE id = $1
         LIMIT 1`,
        [id]
      );
      return mapRow(rows[0] || null);
    },

    async updateAttendance(id, { mark, hours, markedBy }) {
      const { rows } = await query(
        db,
        `UPDATE session_attendance
         SET mark = $2::session_mark, hours = $3, marked_by = $4, marked_at = NOW()
         WHERE id = $1
         RETURNING id, slot_id, session_date, student_id, therapist_id, mark, hours, marked_by, marked_at`,
        [id, mark, hours, markedBy]
      );
      return mapRow(rows[0] || null);
    },

    async getTherapistMonthLog(therapistId, monthPrefix) {
      const { rows } = await query(
        db,
        `SELECT sa.id, sa.session_date, sa.mark, sa.hours, s.name AS student_name, s.admission_no
         FROM session_attendance sa
         JOIN students s ON s.id = sa.student_id
         WHERE sa.therapist_id = $1 AND to_char(sa.session_date, 'YYYY-MM') = $2
         ORDER BY sa.session_date DESC`,
        [therapistId, monthPrefix]
      );
      return mapRows(rows);
    },

    async getAttendanceReport(monthPrefix) {
      const { rows } = await query(
        db,
        `SELECT s.id AS student_id, s.admission_no, s.name AS student_name, s.hours_per_day,
                COALESCE(SUM(CASE WHEN sa.mark = 'attended' THEN sa.hours ELSE 0 END), 0)::numeric AS attended_hours,
                COUNT(sa.id) FILTER (WHERE sa.mark = 'attended')::int AS attended_sessions,
                COUNT(sa.id) FILTER (WHERE sa.mark = 'absent')::int AS absent_sessions
         FROM students s
         LEFT JOIN session_attendance sa
           ON sa.student_id = s.id AND to_char(sa.session_date, 'YYYY-MM') = $1
         WHERE s.status = 'active'
         GROUP BY s.id, s.admission_no, s.name, s.hours_per_day
         ORDER BY s.name ASC`,
        [monthPrefix]
      );
      return mapRows(rows);
    },

    async getStudentAttendance(studentId) {
      const { rows } = await query(
        db,
        `SELECT sa.id, sa.slot_id, sa.session_date, sa.mark, sa.hours, sa.marked_at,
                t.start_at, t.end_at, t.room,
                tt.name AS therapy_name, th.name AS therapist_name
         FROM session_attendance sa
         LEFT JOIN timetable_slots t ON t.id = sa.slot_id
         LEFT JOIN enrolments e ON e.id = t.enrolment_id
         LEFT JOIN therapy_types tt ON tt.id = e.therapy_type_id
         LEFT JOIN users th ON th.id = t.therapist_id
         WHERE sa.student_id = $1
         ORDER BY sa.session_date DESC, sa.marked_at DESC`,
        [studentId]
      );
      return mapRows(rows);
    },

    async listAllAttendance({ from, to, studentId, therapistId } = {}) {
      const params = [];
      const conds = [];
      if (from) { params.push(from); conds.push(`sa.session_date >= $${params.length}::date`); }
      if (to) { params.push(to); conds.push(`sa.session_date <= $${params.length}::date`); }
      if (studentId) { params.push(studentId); conds.push(`sa.student_id = $${params.length}`); }
      if (therapistId) { params.push(therapistId); conds.push(`t.therapist_id = $${params.length}`); }
      const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
      const { rows } = await query(
        db,
        `SELECT sa.id, sa.student_id, sa.slot_id, sa.session_date, sa.mark, sa.hours, sa.marked_at,
                t.start_at, t.end_at, t.room, t.therapist_id,
                tt.name AS therapy_name, th.name AS therapist_name,
                s.name AS student_name
         FROM session_attendance sa
         JOIN students s ON s.id = sa.student_id
         LEFT JOIN timetable_slots t ON t.id = sa.slot_id
         LEFT JOIN enrolments e ON e.id = t.enrolment_id
         LEFT JOIN therapy_types tt ON tt.id = e.therapy_type_id
         LEFT JOIN users th ON th.id = t.therapist_id
         ${where}
         ORDER BY sa.session_date DESC, sa.marked_at DESC
         LIMIT 500`,
        params
      );
      return mapRows(rows);
    },

    async writeAuditLog({ actorId, action, entity, entityId, meta, ip }) {
      await query(
        db,
        `INSERT INTO audit_log (actor_id, action, entity, entity_id, meta, ip)
         VALUES ($1, $2, $3, $4, $5::jsonb, $6::inet)`,
        [actorId, action, entity, String(entityId), meta ? JSON.stringify(meta) : null, ip || null]
      );
    },
  };
}

export const attendanceRepository = createAttendanceRepository();

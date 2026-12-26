import { Conflict } from '../../shared/errors/index.js';
import { query } from '../../shared/db/query.js';
import { mapRow, mapRows } from '../../shared/db/mapRow.js';

export function createTimetableRepository(db = null) {
  return {
    async listSlots({ onDate, from, to, weekday, studentId, therapistId }) {
      const params = [];
      const conds = [];
      if (from && to) {
        params.push(to, from);
        conds.push(`t.valid_from <= $1::date`, `(t.valid_to IS NULL OR t.valid_to >= $2::date)`);
      } else {
        params.push(onDate);
        conds.push(`t.valid_from <= $1::date`, `(t.valid_to IS NULL OR t.valid_to >= $1::date)`);
      }

      if (weekday) {
        params.push(weekday);
        conds.push(`t.weekday = $${params.length}`);
      }
      if (studentId) {
        params.push(studentId);
        conds.push(`t.student_id = $${params.length}`);
      } else {
        conds.push(`s.status = 'active'`);
      }
      if (therapistId) {
        params.push(therapistId);
        conds.push(`t.therapist_id = $${params.length}`);
      }

      const { rows } = await query(
        db,
        `SELECT t.id, t.student_id, s.name AS student_name, s.admission_no,
                t.enrolment_id, e.therapy_type_id, tt.name AS therapy_name, tt.short AS therapy_short,
                t.therapist_id, th.name AS therapist_name,
                t.weekday, t.start_at, t.end_at, t.room, t.note, t.valid_from, t.valid_to
         FROM timetable_slots t
         JOIN students s ON s.id = t.student_id
         JOIN enrolments e ON e.id = t.enrolment_id
         JOIN therapy_types tt ON tt.id = e.therapy_type_id
         JOIN users th ON th.id = t.therapist_id
         WHERE ${conds.join(' AND ')}
         ORDER BY t.weekday ASC, t.start_at ASC`,
        params
      );
      return mapRows(rows);
    },

    async findEnrolment(enrolmentId, tx = db) {
      const { rows } = await query(
        tx,
        `SELECT id, student_id, therapy_type_id, therapist_id, active
         FROM enrolments
         WHERE id = $1 AND active = true
         LIMIT 1`,
        [enrolmentId]
      );
      return mapRow(rows[0] || null);
    },

    async findSlotById(id, tx = db) {
      const { rows } = await query(
        tx,
        `SELECT id, student_id, enrolment_id, therapist_id, weekday, start_at, end_at,
                room, note, valid_from, valid_to, created_by
         FROM timetable_slots
         WHERE id = $1
         LIMIT 1`,
        [id]
      );
      return mapRow(rows[0] || null);
    },

    async findClashes(tx, { studentId, therapistId, weekday, startAt, endAt, validFrom, validTo = null, excludeId }) {
      const params = [therapistId, studentId, weekday, startAt, endAt, validFrom, validTo];
      let excludeClause = '';
      if (excludeId) {
        params.push(excludeId);
        excludeClause = `AND t.id <> $${params.length}`;
      }
      const { rows } = await query(
        tx || db,
        `SELECT t.id, t.weekday, t.start_at, t.end_at,
                th.name AS therapist_name, s.name AS student_name
         FROM timetable_slots t
         JOIN users th ON th.id = t.therapist_id
         JOIN students s ON s.id = t.student_id
         WHERE t.weekday = $3
           AND (t.therapist_id = $1 OR t.student_id = $2)
           AND (t.valid_to IS NULL OR t.valid_to >= $6::date)
           AND ($7::date IS NULL OR t.valid_from <= $7::date)
           AND t.start_at < $5::time
           AND t.end_at > $4::time
           ${excludeClause}`,
        params
      );
      return mapRows(rows);
    },

    async insertSlot(tx, ado) {
      const { rows } = await query(
        tx || db,
        `INSERT INTO timetable_slots
           (student_id, enrolment_id, therapist_id, weekday, start_at, end_at, room, note, valid_from, valid_to, created_by)
         VALUES
           ($1, $2, $3, $4, $5::time, $6::time, $7, $8, $9::date, $10::date, $11)
         RETURNING id, student_id, enrolment_id, therapist_id, weekday, start_at, end_at, room, note, valid_from, valid_to`,
        [
          ado.student_id,
          ado.enrolment_id,
          ado.therapist_id,
          ado.weekday,
          ado.start_at,
          ado.end_at,
          ado.room,
          ado.note ?? null,
          ado.valid_from,
          ado.valid_to,
          ado.created_by,
        ]
      );
      return mapRow(rows[0]);
    },

    async endSlot(tx, id, validToDate) {
      await query(tx || db, `UPDATE timetable_slots SET valid_to = $2::date WHERE id = $1`, [id, validToDate]);
    },

    async deleteSlot(tx, id) {
      const { rows } = await query(
        tx || db,
        `SELECT 1 FROM session_attendance WHERE slot_id = $1 LIMIT 1`,
        [id]
      );
      if (rows.length > 0) {
        throw new Conflict(
          'ATTENDANCE_MARKED',
          'Cannot cancel or move this session because attendance has already been marked by the therapist.'
        );
      }
      await query(tx || db, `DELETE FROM timetable_slots WHERE id = $1`, [id]);
    },
  };
}

export const timetableRepository = createTimetableRepository();

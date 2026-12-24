import { query } from '../../shared/db/query.js';
import { mapRow, mapRows } from '../../shared/db/mapRow.js';

export function createStudentsRepository(db = null) {
  return {
    async search(q) {
      const pattern = `%${q}%`;
      const { rows } = await query(
        db,
        `SELECT s.id, s.admission_no, s.name, s.status, u.name AS parent_name, u.mobile AS parent_mobile
         FROM students s
         JOIN users u ON u.id = s.parent_user_id
         WHERE s.name ILIKE $1 OR s.admission_no ILIKE $1 OR u.name ILIKE $1 OR u.mobile ILIKE $1
         ORDER BY s.name ASC
         LIMIT 10`,
        [pattern]
      );
      return mapRows(rows);
    },

    async listStudents({ q, status, therapistId, limit, offset }) {
      const params = [];
      const conds = [];

      if (status) {
        params.push(status);
        conds.push(`s.status = $${params.length}::student_status`);
      }
      if (q) {
        params.push(`%${q}%`);
        conds.push(
          `(s.name ILIKE $${params.length} OR s.admission_no ILIKE $${params.length} OR u.mobile ILIKE $${params.length})`
        );
      }
      if (therapistId) {
        params.push(therapistId);
        conds.push(
          `EXISTS (SELECT 1 FROM enrolments e WHERE e.student_id = s.id AND e.therapist_id = $${params.length} AND e.active)`
        );
      }

      const where = conds.length > 0 ? `WHERE ${conds.join(' AND ')}` : '';
      const countRes = await query(
        db,
        `SELECT COUNT(*)::int AS total
         FROM students s
         JOIN users u ON u.id = s.parent_user_id
         ${where}`,
        params
      );
      const total = countRes.rows[0]?.total || 0;

      params.push(limit, offset);
      const { rows } = await query(
        db,
        `SELECT s.id, s.admission_no, s.name, s.dob, s.gender, s.status, s.joined_on,
                s.hours_per_day, s.parent_relation,
                u.name AS parent_name, u.mobile AS parent_mobile
         FROM students s
         JOIN users u ON u.id = s.parent_user_id
         ${where}
         ORDER BY s.created_at DESC
         LIMIT $${params.length - 1} OFFSET $${params.length}`,
        params
      );
      return { items: mapRows(rows), total };
    },

    async findById(id) {
      const { rows } = await query(
        db,
        `SELECT s.id, s.admission_no, s.name, s.dob, s.gender, s.address, s.parent_user_id,
                s.parent_relation, s.hours_per_day, s.discount_paise, s.status, s.joined_on,
                s.enquiry_id, s.created_at,
                u.name AS parent_name, u.mobile AS parent_mobile, u.email AS parent_email
         FROM students s
         JOIN users u ON u.id = s.parent_user_id
         WHERE s.id = $1
         LIMIT 1`,
        [id]
      );
      return mapRow(rows[0] || null);
    },

    async getEnrolments(studentId) {
      const { rows } = await query(
        db,
        `SELECT e.id, e.therapy_type_id, tt.name AS therapy_name, tt.short AS therapy_short,
                e.therapist_id, th.name AS therapist_name, e.active
         FROM enrolments e
         JOIN therapy_types tt ON tt.id = e.therapy_type_id
         JOIN users th ON th.id = e.therapist_id
         WHERE e.student_id = $1 AND e.active = true
         ORDER BY tt.name ASC`,
        [studentId]
      );
      return mapRows(rows);
    },

    async getIntakeByStudentOrEnquiry(studentId, enquiryId) {
      const { rows } = await query(
        db,
        `SELECT i.id, i.diagnosis, i.issues, i.food_allergy_details, i.medicines,
                i.weight_kg, i.height_cm, i.child_aadhaar_last4, i.father, i.mother,
                i.method, i.created_at, c.given_by_name AS consent_by, c.given_at AS consent_at
         FROM intakes i
         JOIN consents c ON c.id = i.consent_id
         WHERE i.student_id = $1 OR ($2::uuid IS NOT NULL AND i.enquiry_id = $2)
         LIMIT 1`,
        [studentId, enquiryId || null]
      );
      return mapRow(rows[0] || null);
    },

    async findParentByMobile(tx, mobile) {
      const { rows } = await query(tx || db, `SELECT id FROM users WHERE mobile = $1 AND role = 'parent' LIMIT 1`, [
        mobile,
      ]);
      return rows[0] || null;
    },

    async createParentUser(tx, { name, mobile, email, passwordHash, createdBy }) {
      const { rows } = await query(
        tx || db,
        `INSERT INTO users (role, name, mobile, email, password_hash, must_change_password, created_by)
         VALUES ('parent', $1, $2, $3, $4, true, $5)
         RETURNING id, name, mobile`,
        [name, mobile, email || null, passwordHash, createdBy]
      );
      return mapRow(rows[0]);
    },

    async nextAdmissionNo(tx, year) {
      await query(
        tx || db,
        `INSERT INTO admission_sequences (year, last_no) VALUES ($1, 0) ON CONFLICT (year) DO NOTHING`,
        [year]
      );
      const { rows } = await query(
        tx || db,
        `UPDATE admission_sequences SET last_no = last_no + 1 WHERE year = $1 RETURNING last_no`,
        [year]
      );
      return `BLS-${year}-${String(rows[0].last_no).padStart(3, '0')}`;
    },

    async insertStudent(tx, ado) {
      const { rows } = await query(
        tx || db,
        `INSERT INTO students
           (admission_no, name, dob, gender, address, parent_user_id, parent_relation,
            hours_per_day, discount_paise, joined_on, enquiry_id, created_by)
         VALUES
           ($1, $2, $3::date, $4, $5, $6, $7, $8, $9, $10::date, $11, $12)
         RETURNING id, admission_no, name, dob, gender, address, parent_user_id, parent_relation,
                   hours_per_day, discount_paise, status, joined_on, enquiry_id, created_at`,
        [
          ado.admission_no,
          ado.name,
          ado.dob,
          ado.gender,
          ado.address,
          ado.parent_user_id,
          ado.parent_relation,
          ado.hours_per_day,
          ado.discount_paise,
          ado.joined_on,
          ado.enquiry_id,
          ado.created_by,
        ]
      );
      return mapRow(rows[0]);
    },

    async replaceEnrolments(tx, studentId, enrolmentADOs) {
      await query(tx || db, `DELETE FROM enrolments WHERE student_id = $1`, [studentId]);
      const inserted = [];
      for (const ado of enrolmentADOs) {
        const { rows } = await query(
          tx || db,
          `INSERT INTO enrolments (student_id, therapy_type_id, therapist_id, active)
           VALUES ($1, $2, $3, true)
           RETURNING id, student_id, therapy_type_id, therapist_id, active`,
          [ado.student_id, ado.therapy_type_id, ado.therapist_id]
        );
        inserted.push(mapRow(rows[0]));
      }
      return inserted;
    },

    async linkIntakeToStudent(tx, enquiryId, studentId) {
      await query(tx || db, `UPDATE intakes SET student_id = $2, updated_at = NOW() WHERE enquiry_id = $1`, [
        enquiryId,
        studentId,
      ]);
    },

    async updateStudent(id, ado) {
      const { rows } = await query(
        db,
        `UPDATE students
         SET name = COALESCE($2, name),
             address = COALESCE($3, address),
             hours_per_day = COALESCE($4, hours_per_day),
             discount_paise = COALESCE($5, discount_paise),
             status = COALESCE($6::student_status, status),
             updated_at = NOW()
         WHERE id = $1
         RETURNING id, admission_no, name, address, hours_per_day, discount_paise, status, updated_at`,
        [id, ado.name, ado.address, ado.hours_per_day, ado.discount_paise, ado.status]
      );
      return mapRow(rows[0] || null);
    },

    async writeAuditLog(tx, { actorId, action, entity, entityId, meta, ip }) {
      await query(
        tx || db,
        `INSERT INTO audit_log (actor_id, action, entity, entity_id, meta, ip)
         VALUES ($1, $2, $3, $4, $5::jsonb, $6::inet)`,
        [actorId, action, entity, String(entityId), meta ? JSON.stringify(meta) : null, ip || null]
      );
    },
  };
}

export const studentsRepository = createStudentsRepository();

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
        `SELECT s.id, s.admission_no, s.name, s.dob, s.gender, s.address, s.avatar_url, s.status, s.joined_on,
                s.hours_per_day, s.discount_paise, s.parent_relation, s.enquiry_id,
                u.name AS parent_name, u.mobile AS parent_mobile, u.email AS parent_email,
                COALESCE(
                  (SELECT json_agg(json_build_object(
                    'id', e.id,
                    'therapyTypeId', e.therapy_type_id,
                    'therapyName', tt.name,
                    'therapistId', e.therapist_id,
                    'therapistName', th.name
                  ) ORDER BY tt.name ASC)
                  FROM enrolments e
                  JOIN therapy_types tt ON tt.id = e.therapy_type_id
                  JOIN users th ON th.id = e.therapist_id
                  WHERE e.student_id = s.id AND e.active = true),
                  '[]'::json
                ) AS enrolments,
                (SELECT json_build_object(
                  'id', i.id,
                  'place', i.place,
                  'weightKg', i.weight_kg,
                  'heightCm', i.height_cm,
                  'diagnosis', i.diagnosis,
                  'aadhaarLast4', i.child_aadhaar_last4,
                  'issues', i.issues,
                  'foodAllergyDetails', i.food_allergy_details,
                  'medicines', i.medicines,
                  'father', i.father,
                  'mother', i.mother,
                  'reportUrl', i.report_url
                )
                FROM intakes i
                WHERE i.student_id = s.id OR (s.enquiry_id IS NOT NULL AND i.enquiry_id = s.enquiry_id)
                LIMIT 1) AS intake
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
        `SELECT s.id, s.admission_no, s.name, s.dob, s.gender, s.address, s.avatar_url, s.parent_user_id,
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
      await query(tx || db, `UPDATE enrolments SET active = false WHERE student_id = $1`, [studentId]);
      const inserted = [];
      for (const ado of enrolmentADOs) {
        const { rows } = await query(
          tx || db,
          `INSERT INTO enrolments (student_id, therapy_type_id, therapist_id, active)
           VALUES ($1, $2, $3, true)
           ON CONFLICT (student_id, therapy_type_id) DO UPDATE SET
             therapist_id = EXCLUDED.therapist_id,
             active = true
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

    async updateStudent(id, ado, tx = db) {
      const { rows } = await query(
        tx || db,
        `UPDATE students
         SET name = COALESCE($2, name),
             dob = COALESCE($3::date, dob),
             gender = COALESCE($4, gender),
             address = CASE WHEN $5::text IS NOT NULL THEN $5 ELSE address END,
             hours_per_day = COALESCE($6, hours_per_day),
             discount_paise = COALESCE($7, discount_paise),
             status = COALESCE($8::student_status, status),
             avatar_url = CASE WHEN $9::text IS NOT NULL THEN $9 ELSE avatar_url END,
             parent_relation = COALESCE($10, parent_relation),
             joined_on = COALESCE($11::date, joined_on),
             updated_at = NOW()
         WHERE id = $1
         RETURNING id, admission_no, name, dob, gender, address, avatar_url, hours_per_day, discount_paise, status, joined_on, parent_relation, updated_at`,
        [
          id,
          ado.name,
          ado.dob ?? null,
          ado.gender ?? null,
          ado.address,
          ado.hours_per_day,
          ado.discount_paise,
          ado.status,
          ado.avatar_url ?? null,
          ado.parent_relation ?? null,
          ado.joined_on ?? null,
        ]
      );
      return mapRow(rows[0] || null);
    },

    async updateParentEmail(tx, parentUserId, email) {
      await query(tx || db, `UPDATE users SET email = $2, updated_at = NOW() WHERE id = $1`, [
        parentUserId,
        email || null,
      ]);
    },

    async updateParentMobile(tx, parentUserId, mobile) {
      await query(tx || db, `UPDATE users SET mobile = $2, updated_at = NOW() WHERE id = $1`, [
        parentUserId,
        mobile,
      ]);
    },

    async hasStudentPaymentsOrReceipts(tx, studentId) {
      const { rows } = await query(
        tx || db,
        `SELECT 1 FROM fees WHERE student_id = $1 AND paid_paise > 0
         UNION ALL
         SELECT 1 FROM payments p JOIN fees f ON f.id = p.fee_id WHERE f.student_id = $1
         LIMIT 1`,
        [studentId]
      );
      return rows.length > 0;
    },

    async deleteStudentCascade(tx, studentId) {
      await query(
        tx,
        `DELETE FROM session_attendance WHERE slot_id IN (SELECT id FROM timetable_slots WHERE student_id = $1)`,
        [studentId]
      );
      await query(tx, `DELETE FROM timetable_slots WHERE student_id = $1`, [studentId]);
      await query(tx, `DELETE FROM enrolments WHERE student_id = $1`, [studentId]);
      await query(
        tx,
        `DELETE FROM receipts WHERE student_id = $1 OR payment_id IN (SELECT p.id FROM payments p JOIN fees f ON f.id = p.fee_id WHERE f.student_id = $1)`,
        [studentId]
      );
      await query(tx, `DELETE FROM payments WHERE fee_id IN (SELECT id FROM fees WHERE student_id = $1)`, [studentId]);
      await query(tx, `DELETE FROM qr_proofs WHERE fee_id IN (SELECT id FROM fees WHERE student_id = $1)`, [studentId]);
      await query(tx, `DELETE FROM payment_orders WHERE fee_id IN (SELECT id FROM fees WHERE student_id = $1)`, [studentId]);
      await query(tx, `DELETE FROM fees WHERE student_id = $1`, [studentId]);
      await query(tx, `DELETE FROM intakes WHERE student_id = $1`, [studentId]);
      await query(tx, `UPDATE enquiries SET student_id = NULL WHERE student_id = $1`, [studentId]);
      await query(tx, `UPDATE owner_appointments SET student_id = NULL WHERE student_id = $1`, [studentId]);
      await query(tx, `DELETE FROM students WHERE id = $1`, [studentId]);
    },

    async upsertStudentIntake(tx, { studentId, enquiryId, intake, childName, dob, gender, userId, ip }) {
      const existing = await query(
        tx,
        `SELECT id FROM intakes WHERE student_id = $1 OR ($2::uuid IS NOT NULL AND enquiry_id = $2) LIMIT 1`,
        [studentId, enquiryId || null]
      );
      const c = intake.child || {};
      const age = c.age ?? (dob ? Math.max(1, new Date().getFullYear() - Number(String(dob).slice(0, 4))) : 4);
      if (existing.rows.length > 0) {
        await query(
          tx,
          `UPDATE intakes
           SET student_id = $2,
               child_name = COALESCE($3, child_name),
               child_age = COALESCE($4, child_age),
               gender = COALESCE($5, gender),
               place = CASE WHEN $6::text IS NOT NULL THEN $6 ELSE place END,
               weight_kg = $7,
               height_cm = $8,
               diagnosis = CASE WHEN $9::text IS NOT NULL THEN NULLIF($9::text, '') ELSE diagnosis END,
               child_aadhaar_last4 = $10,
               issues = COALESCE($11, issues),
               food_allergy_details = $12,
               medicines = $13,
               father = COALESCE($14::jsonb, father),
               mother = COALESCE($15::jsonb, mother),
               report_url = COALESCE($16, report_url),
               updated_at = NOW()
           WHERE id = $1`,
          [
            existing.rows[0].id,
            studentId,
            c.name || childName || null,
            age,
            c.gender || gender || null,
            c.place ?? null,
            c.weightKg ?? null,
            c.heightCm ?? null,
            c.diagnosis ?? null,
            c.aadhaarLast4 ?? null,
            intake.issues ?? null,
            intake.foodAllergyDetails ?? null,
            intake.medicines ?? null,
            intake.father ? JSON.stringify(intake.father) : null,
            intake.mother ? JSON.stringify(intake.mother) : null,
            intake.reportUrl ?? null,
          ]
        );
      } else {
        const consentRes = await query(
          tx,
          `INSERT INTO consents (given_by_name, method, text_version, given_at, ip, recorded_by)
           VALUES ($1, 'paper'::consent_method, 'v1.0', NOW(), $2::inet, $3)
           RETURNING id`,
          [intake.mother?.name || intake.father?.name || 'Parent', ip || null, userId || null]
        );
        await query(
          tx,
          `INSERT INTO intakes
             (enquiry_id, student_id, consent_id, child_name, child_age, gender, place,
              weight_kg, height_cm, diagnosis, child_aadhaar_last4, issues, food_allergy_details,
              medicines, father, mother, report_url, method, filled_by)
           VALUES
             ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15::jsonb, $16::jsonb, $17, 'paper'::consent_method, $18)`,
          [
            enquiryId || null,
            studentId,
            consentRes.rows[0].id,
            c.name || childName || 'Student',
            age,
            c.gender || gender || 'boy',
            c.place ?? null,
            c.weightKg ?? null,
            c.heightCm ?? null,
            c.diagnosis ?? null,
            c.aadhaarLast4 ?? null,
            intake.issues || [],
            intake.foodAllergyDetails ?? null,
            intake.medicines ?? null,
            intake.father ? JSON.stringify(intake.father) : null,
            intake.mother ? JSON.stringify(intake.mother) : null,
            intake.reportUrl ?? null,
            userId || null,
          ]
        );
      }
    },

    async resolveSlabPaise(tx, hoursPerDay) {
      const exact = await query(
        tx || db,
        `SELECT monthly_paise FROM fee_slabs WHERE hours = $1 ORDER BY effective_from DESC LIMIT 1`,
        [hoursPerDay]
      );
      if (exact.rows.length) return Number(exact.rows[0].monthly_paise || 0);
      const base = await query(
        tx || db,
        `SELECT monthly_paise FROM fee_slabs WHERE hours = 1 ORDER BY effective_from DESC LIMIT 1`
      );
      if (!base.rows.length) return null;
      return Math.round(Number(base.rows[0].monthly_paise || 0) * Number(hoursPerDay));
    },

    async upsertInitialFeeInvoice(tx, { studentId, hoursPerDay, discountPaise = 0, joinedOn }) {
      const slabPaise = await this.resolveSlabPaise(tx, hoursPerDay);
      if (slabPaise == null) return;
      const iso = String(joinedOn || new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })).slice(0, 10);
      const [y, m, d] = iso.split('-').map(Number);
      const monthDate = `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-01`;
      const daysInMonth = y && m ? new Date(y, m, 0).getDate() : 30;
      const joinDay = d || 1;
      const billDays = Math.max(1, daysInMonth - joinDay + 1);
      const isProrata = joinDay > 1;
      const prorataSlab = isProrata ? Math.round((slabPaise * billDays) / daysInMonth / 100) * 100 : slabPaise;
      const prorataDisc = isProrata ? Math.round((Number(discountPaise || 0) * billDays) / daysInMonth / 100) * 100 : Number(discountPaise || 0);
      const amountPaise = Math.max(0, prorataSlab - prorataDisc);
      const dueOn = iso;
      const prorataNote = isProrata ? `Pro-rata (${billDays}/${daysInMonth} days)` : null;

      await query(
        tx || db,
        `INSERT INTO fees
           (student_id, month, slab_hours, slab_paise, discount_paise, amount_paise, due_on, prorata_note, status, paid_paise)
         VALUES
           ($1, $2::date, $3, $4, $5, $6, $7::date, $8, 'due', 0)
         ON CONFLICT (student_id, month) DO NOTHING`,
        [studentId, monthDate, hoursPerDay, prorataSlab, prorataDisc, amountPaise, dueOn, prorataNote]
      );

      // Also ensure every month from the month after joining up to the current IST month exists
      const curYm = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }).slice(0, 7);
      const [cy, cm] = curYm.split('-').map(Number);
      let ny = y;
      let nm = m + 1;
      if (nm > 12) { nm = 1; ny += 1; }
      const fullNetPaise = Math.max(0, slabPaise - Number(discountPaise || 0));
      let guard = 0;
      while ((ny < cy || (ny === cy && nm <= cm)) && guard < 36) {
        guard += 1;
        const ym = `${String(ny).padStart(4, '0')}-${String(nm).padStart(2, '0')}`;
        await query(
          tx || db,
          `INSERT INTO fees
             (student_id, month, slab_hours, slab_paise, discount_paise, amount_paise, due_on, prorata_note, status, paid_paise)
           VALUES
             ($1, $2::date, $3, $4, $5, $6, $7::date, NULL, 'due', 0)
           ON CONFLICT (student_id, month) DO NOTHING`,
          [studentId, `${ym}-01`, hoursPerDay, slabPaise, Number(discountPaise || 0), fullNetPaise, `${ym}-01`]
        );
        nm += 1;
        if (nm > 12) { nm = 1; ny += 1; }
      }
    },

    async recalcUnpaidInitialFee(tx, { studentId, hoursPerDay, discountPaise = 0, joinedOn }) {
      const slabPaise = await this.resolveSlabPaise(tx, hoursPerDay);
      if (slabPaise == null) return;
      const iso = String(joinedOn).slice(0, 10);
      const [y, m, d] = iso.split('-').map(Number);
      const monthDate = `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-01`;
      const daysInMonth = y && m ? new Date(y, m, 0).getDate() : 30;
      const joinDay = d || 1;
      const billDays = Math.max(1, daysInMonth - joinDay + 1);
      const isProrata = joinDay > 1;
      const prorataSlab = isProrata ? Math.round((slabPaise * billDays) / daysInMonth / 100) * 100 : slabPaise;
      const prorataDisc = isProrata ? Math.round((Number(discountPaise || 0) * billDays) / daysInMonth / 100) * 100 : Number(discountPaise || 0);
      const amountPaise = Math.max(0, prorataSlab - prorataDisc);
      const dueOn = iso;
      const prorataNote = isProrata ? `Pro-rata (${billDays}/${daysInMonth} days)` : null;

      await query(
        tx || db,
        `INSERT INTO fees
           (student_id, month, slab_hours, slab_paise, discount_paise, amount_paise, due_on, prorata_note, status, paid_paise)
         VALUES
           ($1, $2::date, $3, $4, $5, $6, $7::date, $8, 'due', 0)
         ON CONFLICT (student_id, month) DO UPDATE
           SET slab_hours = EXCLUDED.slab_hours,
               slab_paise = EXCLUDED.slab_paise,
               discount_paise = EXCLUDED.discount_paise,
               amount_paise = EXCLUDED.amount_paise,
               due_on = EXCLUDED.due_on,
               prorata_note = EXCLUDED.prorata_note,
               updated_at = NOW()
         WHERE fees.paid_paise = 0`,
        [studentId, monthDate, hoursPerDay, prorataSlab, prorataDisc, amountPaise, dueOn, prorataNote]
      );

      // Ensure every month from the month after joining up to the current IST month exists
      const curYm = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }).slice(0, 7);
      const [cy, cm] = curYm.split('-').map(Number);
      let ny = y;
      let nm = m + 1;
      if (nm > 12) { nm = 1; ny += 1; }
      const fullNetPaise = Math.max(0, slabPaise - Number(discountPaise || 0));
      let guard = 0;
      while ((ny < cy || (ny === cy && nm <= cm)) && guard < 36) {
        guard += 1;
        const ym = `${String(ny).padStart(4, '0')}-${String(nm).padStart(2, '0')}`;
        await query(
          tx || db,
          `INSERT INTO fees
             (student_id, month, slab_hours, slab_paise, discount_paise, amount_paise, due_on, prorata_note, status, paid_paise)
           VALUES
             ($1, $2::date, $3, $4, $5, $6, $7::date, NULL, 'due', 0)
           ON CONFLICT (student_id, month) DO NOTHING`,
          [studentId, `${ym}-01`, hoursPerDay, slabPaise, Number(discountPaise || 0), fullNetPaise, `${ym}-01`]
        );
        nm += 1;
        if (nm > 12) { nm = 1; ny += 1; }
      }
    },

    async syncUpcomingFeeInvoices(tx, { studentId, hoursPerDay, discountPaise = 0 }) {
      const slabPaise = await this.resolveSlabPaise(tx, hoursPerDay);
      if (slabPaise == null) return;
      const curMonth = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }).slice(0, 7) + '-01';
      const fullNetPaise = Math.max(0, slabPaise - Number(discountPaise || 0));
      await query(
        tx || db,
        `UPDATE fees
         SET slab_hours = $3,
             slab_paise = $4,
             discount_paise = $5,
             amount_paise = $6,
             updated_at = NOW()
         WHERE student_id = $1
           AND month > $2::date
           AND paid_paise = 0
           AND status = 'due'`,
        [studentId, curMonth, hoursPerDay, slabPaise, Number(discountPaise || 0), fullNetPaise]
      );
    },

    async deleteUnpaidFutureFees(tx, studentId) {
      const curMonth = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }).slice(0, 7) + '-01';
      await query(
        tx || db,
        `DELETE FROM fees
         WHERE student_id = $1
           AND month > $2::date
           AND paid_paise = 0
           AND status = 'due'`,
        [studentId, curMonth]
      );
    },

    async ensureFeesForBookedRange(tx, { studentId, validFrom, validTo }) {
      const stRes = await query(
        tx || db,
        `SELECT hours_per_day, discount_paise, joined_on, status FROM students WHERE id = $1 LIMIT 1`,
        [studentId]
      );
      if (!stRes.rows.length || stRes.rows[0].status !== 'active') return;
      const st = stRes.rows[0];
      const hoursPerDay = Number(st.hours_per_day || 1);
      const discountPaise = Number(st.discount_paise || 0);
      const joinedIso =
        st.joined_on instanceof Date
          ? st.joined_on.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
          : String(st.joined_on).slice(0, 10);
      const joinedMonth = joinedIso.slice(0, 7);

      const slabPaise = await this.resolveSlabPaise(tx, hoursPerDay);
      if (slabPaise == null) return;

      const startIso = String(validFrom).slice(0, 10);
      const endIso = validTo ? String(validTo).slice(0, 10) : startIso;
      const [sy, sm] = startIso.split('-').map(Number);
      const [ey, em] = endIso.split('-').map(Number);
      let y = sy;
      let m = sm;
      let guard = 0;
      while ((y < ey || (y === ey && m <= em)) && guard < 12) {
        guard += 1;
        const ym = `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}`;
        if (ym === joinedMonth) {
          await this.upsertInitialFeeInvoice(tx, {
            studentId,
            hoursPerDay,
            discountPaise,
            joinedOn: joinedIso,
          });
        } else {
          const monthDate = `${ym}-01`;
          const dueOn = `${ym}-01`;
          const amountPaise = Math.max(0, slabPaise - discountPaise);
          await query(
            tx || db,
            `INSERT INTO fees
               (student_id, month, slab_hours, slab_paise, discount_paise, amount_paise, due_on, prorata_note, status, paid_paise)
             VALUES
               ($1, $2::date, $3, $4, $5, $6, $7::date, NULL, 'due', 0)
             ON CONFLICT (student_id, month) DO NOTHING`,
            [studentId, monthDate, hoursPerDay, slabPaise, discountPaise, amountPaise, dueOn]
          );
        }
        m += 1;
        if (m > 12) {
          m = 1;
          y += 1;
        }
      }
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

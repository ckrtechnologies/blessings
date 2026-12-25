import { query } from '../../shared/db/query.js';
import { withTx } from '../../shared/db/withTx.js';
import { mapRow, mapRows } from '../../shared/db/mapRow.js';

export function createEnquiriesRepository(db = null) {
  return {
    async listEnquiries({ status, q, limit, offset }) {
      const params = [];
      const conditions = [];

      if (status) {
        params.push(status);
        conditions.push(`e.status = $${params.length}::enquiry_status`);
      }
      if (q) {
        params.push(`%${q}%`);
        conditions.push(
          `(e.child_name ILIKE $${params.length} OR e.parent_name ILIKE $${params.length} OR e.mobile ILIKE $${params.length} OR e.code ILIKE $${params.length})`
        );
      }

      const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      const countRes = await query(db, `SELECT COUNT(*)::int AS total FROM enquiries e ${where}`, params);
      const total = countRes.rows[0]?.total || 0;

      params.push(limit, offset);
      const { rows } = await query(
        db,
        `SELECT e.id, e.code, e.child_name, e.child_age, e.parent_name, e.mobile, e.concern,
                e.source, e.notes, e.status, e.follow_up_on, e.intake_status, e.student_id,
                e.logged_by, u.name AS logged_by_name,
                (SELECT COUNT(*)::int FROM enquiry_interactions ei WHERE ei.enquiry_id = e.id) AS interaction_count,
                e.created_at, e.updated_at
         FROM enquiries e
         LEFT JOIN users u ON u.id = e.logged_by
         ${where}
         ORDER BY e.created_at DESC
         LIMIT $${params.length - 1} OFFSET $${params.length}`,
        params
      );

      return { items: mapRows(rows), total };
    },

    async findById(id, tx = db) {
      const { rows } = await query(
        tx,
        `SELECT id, code, child_name, child_age, parent_name, mobile, concern, source, notes,
                status, follow_up_on, intake_status, student_id, logged_by, created_at, updated_at
         FROM enquiries
         WHERE id = $1
         LIMIT 1`,
        [id]
      );
      return mapRow(rows[0] || null);
    },

    async findOpenByMobile(mobile, tx = db) {
      const { rows } = await query(
        tx,
        `SELECT id, code, child_name, status
         FROM enquiries
         WHERE mobile = $1 AND status NOT IN ('converted', 'not_interested')
         ORDER BY created_at DESC
         LIMIT 1`,
        [mobile]
      );
      return mapRow(rows[0] || null);
    },

    async insertEnquiry(tx, ado) {
      const { rows } = await query(
        tx || db,
        `INSERT INTO enquiries
           (code, child_name, child_age, parent_name, mobile, concern, source, notes, status, follow_up_on, logged_by)
         VALUES
           ('E-' || nextval('enquiry_code_seq')::text, $1, $2, $3, $4, $5, $6, $7, $8::enquiry_status, $9, $10)
         RETURNING id, code, child_name, child_age, parent_name, mobile, concern, source, notes,
                   status, follow_up_on, intake_status, student_id, logged_by, created_at`,
        [
          ado.child_name,
          ado.child_age,
          ado.parent_name,
          ado.mobile,
          ado.concern,
          ado.source,
          ado.notes,
          ado.status,
          ado.follow_up_on,
          ado.logged_by,
        ]
      );
      return mapRow(rows[0]);
    },

    async updateEnquiry(id, ado, tx = db) {
      const { rows } = await query(
        tx,
        `UPDATE enquiries
         SET status = COALESCE($2::enquiry_status, status),
             follow_up_on = COALESCE($3::date, follow_up_on),
             notes = COALESCE($4, notes),
             updated_at = NOW()
         WHERE id = $1
         RETURNING id, code, child_name, child_age, parent_name, mobile, concern, source, notes,
                   status, follow_up_on, intake_status, student_id, updated_at`,
        [id, ado.status, ado.follow_up_on, ado.notes]
      );
      return mapRow(rows[0] || null);
    },

    async markConverted(tx, enquiryId, studentId) {
      await query(
        tx || db,
        `UPDATE enquiries
         SET status = 'converted', student_id = $2, updated_at = NOW()
         WHERE id = $1`,
        [enquiryId, studentId]
      );
    },

    async setIntakeStatus(tx, enquiryId, intakeStatus) {
      await query(
        tx || db,
        `UPDATE enquiries
         SET intake_status = $2::intake_status, updated_at = NOW()
         WHERE id = $1`,
        [enquiryId, intakeStatus]
      );
    },

    async listInteractions(enquiryId) {
      const { rows } = await query(
        db,
        `SELECT ei.id, ei.enquiry_id, ei.channel, ei.note, ei.logged_by,
                COALESCE(u.name, 'Front Desk') AS logged_by_name, ei.created_at
         FROM enquiry_interactions ei
         LEFT JOIN users u ON u.id = ei.logged_by
         WHERE ei.enquiry_id = $1
         ORDER BY ei.created_at DESC`,
        [enquiryId]
      );
      return mapRows(rows);
    },

    async insertInteraction({ enquiryId, channel, note, loggedBy }, tx = db) {
      const { rows } = await query(
        tx || db,
        `INSERT INTO enquiry_interactions (enquiry_id, channel, note, logged_by)
         VALUES ($1, $2, $3, $4)
         RETURNING id, enquiry_id, channel, note, logged_by, created_at`,
        [enquiryId, channel, note, loggedBy]
      );
      return mapRow(rows[0]);
    },

    async deleteEnquiry(enquiryId) {
      return withTx(async (tx) => {
        await query(tx, `DELETE FROM enquiry_interactions WHERE enquiry_id = $1`, [enquiryId]);
        await query(tx, `DELETE FROM intake_links WHERE enquiry_id = $1`, [enquiryId]);
        await query(tx, `DELETE FROM intakes WHERE enquiry_id = $1`, [enquiryId]);
        await query(tx, `DELETE FROM owner_appointments WHERE enquiry_id = $1`, [enquiryId]);
        const { rows } = await query(tx, `DELETE FROM enquiries WHERE id = $1 RETURNING id`, [enquiryId]);
        return rows[0] || null;
      });
    },
  };
}

export const enquiriesRepository = createEnquiriesRepository();

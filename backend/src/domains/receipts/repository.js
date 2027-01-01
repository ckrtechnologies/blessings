import { query } from '../../shared/db/query.js';
import { mapRow, mapRows } from '../../shared/db/mapRow.js';

export function createReceiptsRepository(db = null) {
  return {
    async listReceipts({ q, source, from, to, studentId }) {
      const params = [];
      const conds = [];

      if (source) {
        params.push(source);
        conds.push(`p.source = $${params.length}::payment_source`);
      }
      if (from) {
        params.push(from);
        conds.push(`p.received_on >= $${params.length}::date`);
      }
      if (to) {
        params.push(to);
        conds.push(`p.received_on <= $${params.length}::date`);
      }
      if (studentId) {
        params.push(studentId);
        conds.push(`r.student_id = $${params.length}`);
      }
      if (q) {
        params.push(`%${q}%`);
        conds.push(`(r.no ILIKE $${params.length} OR s.name ILIKE $${params.length})`);
      }

      const where = conds.length > 0 ? `WHERE ${conds.join(' AND ')}` : '';
      const { rows } = await query(
        db,
        `SELECT r.id, r.no, r.issued_at, r.student_id,
                s.name AS student_name, s.admission_no,
                p.amount_paise, p.source, p.received_on, f.month,
                eb.name AS recorded_by_name
         FROM receipts r
         JOIN payments p ON p.id = r.payment_id
         JOIN fees f ON f.id = p.fee_id
         JOIN students s ON s.id = r.student_id
         LEFT JOIN users eb ON eb.id = p.entered_by
         ${where}
         ORDER BY r.issued_at DESC`,
        params
      );
      return mapRows(rows);
    },

    async findById(id) {
      const { rows } = await query(
        db,
        `SELECT r.id, r.no, r.issued_at, r.student_id,
                s.name AS student_name, s.admission_no, s.parent_user_id, s.hours_per_day,
                pu.name AS parent_name, pu.mobile AS parent_phone,
                cu.name AS collected_by_name,
                eb.name AS recorded_by_name,
                p.amount_paise, p.source, p.ref, p.received_on,
                f.month, f.amount_paise AS fee_amount_paise, f.paid_paise AS fee_paid_paise,
                f.discount_paise, f.prorata_note
         FROM receipts r
         JOIN payments p ON p.id = r.payment_id
         JOIN fees f ON f.id = p.fee_id
         JOIN students s ON s.id = r.student_id
         LEFT JOIN users pu ON pu.id = s.parent_user_id
         LEFT JOIN users cu ON cu.id = p.collected_by
         LEFT JOIN users eb ON eb.id = p.entered_by
         WHERE r.id = $1
         LIMIT 1`,
        [id]
      );
      return mapRow(rows[0] || null);
    },
  };
}

export const receiptsRepository = createReceiptsRepository();

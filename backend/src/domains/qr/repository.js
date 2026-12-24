import { query } from '../../shared/db/query.js';
import { mapRow, mapRows } from '../../shared/db/mapRow.js';

export function createQrRepository(db = null) {
  return {
    async listProofs(status) {
      const params = [];
      let where = '';
      if (status) {
        params.push(status);
        where = `WHERE q.status = $1::qr_status`;
      }
      const { rows } = await query(
        db,
        `SELECT q.id, q.code, q.fee_id, q.utr, q.amount_paise, q.paid_on, q.upi_app,
                q.file_id, q.status, q.reason, q.decided_at, q.created_at,
                f.month, s.name AS student_name, s.admission_no
         FROM qr_proofs q
         JOIN fees f ON f.id = q.fee_id
         JOIN students s ON s.id = f.student_id
         ${where}
         ORDER BY q.created_at DESC`,
        params
      );
      return mapRows(rows);
    },

    async findByUtr(utr) {
      const { rows } = await query(db, `SELECT id FROM qr_proofs WHERE utr = $1 LIMIT 1`, [utr]);
      return rows[0] || null;
    },

    async findById(id, tx = db) {
      const { rows } = await query(
        tx,
        `SELECT q.id, q.code, q.fee_id, q.utr, q.amount_paise, q.paid_on, q.upi_app,
                q.file_id, q.status, q.reason, f.due_on
         FROM qr_proofs q
         JOIN fees f ON f.id = q.fee_id
         WHERE q.id = $1
         LIMIT 1`,
        [id]
      );
      return mapRow(rows[0] || null);
    },

    async insertProof(tx, ado) {
      const { rows } = await query(
        tx || db,
        `INSERT INTO qr_proofs
           (code, fee_id, utr, amount_paise, paid_on, upi_app, file_id, status, uploaded_by)
         VALUES
           ('QR-' || LPAD((SELECT COUNT(*) + 1 FROM qr_proofs)::text, 4, '0'),
            $1, $2, $3, $4::date, $5, $6, $7::qr_status, $8)
         RETURNING id, code, fee_id, utr, amount_paise, paid_on, upi_app, file_id, status, created_at`,
        [
          ado.fee_id,
          ado.utr,
          ado.amount_paise,
          ado.paid_on,
          ado.upi_app,
          ado.file_id,
          ado.status,
          ado.uploaded_by,
        ]
      );
      return mapRow(rows[0]);
    },

    async markDecided(tx, id, { status, reason = null, decidedBy }) {
      const { rows } = await query(
        tx || db,
        `UPDATE qr_proofs
         SET status = $2::qr_status, reason = $3, decided_by = $4, decided_at = NOW()
         WHERE id = $1
         RETURNING id, code, fee_id, status, reason, decided_at`,
        [id, status, reason, decidedBy]
      );
      return mapRow(rows[0]);
    },
  };
}

export const qrRepository = createQrRepository();

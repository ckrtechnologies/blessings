import { query } from '../../shared/db/query.js';
import { withTx } from '../../shared/db/withTx.js';
import { mapRow, mapRows } from '../../shared/db/mapRow.js';

export function createFeesRepository(db = null) {
  return {
    async listSlabs() {
      const { rows } = await query(
        db,
        `SELECT DISTINCT ON (hours) id, hours, monthly_paise, effective_from
         FROM fee_slabs
         WHERE effective_from <= (NOW() AT TIME ZONE 'Asia/Kolkata')::date
         ORDER BY hours ASC, effective_from DESC`
      );
      return mapRows(rows);
    },

    async replaceSlabs({ effectiveFrom, slabs, userId }) {
      return withTx(async (tx) => {
        const hoursList = slabs.map((s) => Number(s.hours));
        await query(tx, `DELETE FROM fee_slabs WHERE effective_from = $1::date`, [effectiveFrom]);
        await query(
          tx,
          `DELETE FROM fee_slabs WHERE effective_from <= $1::date AND hours <> ALL($2::numeric[])`,
          [effectiveFrom, hoursList]
        );
        const inserted = [];
        for (const s of slabs) {
          const { rows } = await query(
            tx,
            `INSERT INTO fee_slabs (hours, monthly_paise, effective_from, created_by)
             VALUES ($1, $2, $3::date, $4)
             ON CONFLICT (hours, effective_from) DO UPDATE SET monthly_paise = EXCLUDED.monthly_paise
             RETURNING id, hours, monthly_paise, effective_from`,
            [s.hours, s.monthlyPaise, effectiveFrom, userId]
          );
          inserted.push(mapRow(rows[0]));
        }
        return inserted;
      });
    },

    async getStudentLedger(studentId) {
      const feeRes = await query(
        db,
        `SELECT id, month, amount_paise, paid_paise, status, due_on, prorata_note
         FROM fees
         WHERE student_id = $1
         ORDER BY month DESC`,
        [studentId]
      );
      const payRes = await query(
        db,
        `SELECT p.id, p.fee_id, p.source, p.ref, p.amount_paise, p.received_on, p.excess,
                r.id AS receipt_id, r.no AS receipt_no,
                eb.name AS recorded_by_name
         FROM payments p
         JOIN fees f ON f.id = p.fee_id
         LEFT JOIN receipts r ON r.payment_id = p.id
         LEFT JOIN users eb ON eb.id = p.entered_by
         WHERE f.student_id = $1
         ORDER BY p.received_on DESC, p.created_at DESC`,
        [studentId]
      );
      return {
        fees: mapRows(feeRes.rows),
        payments: mapRows(payRes.rows),
      };
    },

    async listDues(filter) {
      const params = [];
      let where = `WHERE f.status <> 'paid'`;
      if (filter === 'overdue') {
        where = `WHERE (f.status = 'overdue'::fee_status OR (f.status = 'due'::fee_status AND f.due_on < (NOW() AT TIME ZONE 'Asia/Kolkata')::date))`;
      } else if (filter === 'due') {
        where = `WHERE f.status = 'due'::fee_status AND f.due_on >= (NOW() AT TIME ZONE 'Asia/Kolkata')::date`;
      } else if (filter) {
        params.push(filter);
        where = `WHERE f.status = $1::fee_status`;
      }
      const { rows } = await query(
        db,
        `SELECT f.id, f.student_id, s.admission_no, s.name AS student_name,
                s.avatar_url, s.status AS student_status,
                f.month, f.amount_paise, f.paid_paise, f.due_on,
                CASE
                  WHEN f.status = 'due'::fee_status AND f.due_on < (NOW() AT TIME ZONE 'Asia/Kolkata')::date
                  THEN 'overdue'::fee_status
                  ELSE f.status
                END AS status
         FROM fees f
         JOIN students s ON s.id = f.student_id
         ${where}
         ORDER BY f.due_on ASC`,
        params
      );
      return mapRows(rows);
    },

    async lockFeeForUpdate(tx, feeId) {
      const { rows } = await query(
        tx || db,
        `SELECT id, student_id, month, amount_paise, paid_paise, status, due_on
         FROM fees
         WHERE id = $1
         FOR UPDATE`,
        [feeId]
      );
      return mapRow(rows[0] || null);
    },

    async findPaymentBySourceRef(tx, source, ref) {
      const { rows } = await query(
        tx || db,
        `SELECT p.id, p.fee_id, p.amount_paise, r.no AS receipt_no
         FROM payments p
         LEFT JOIN receipts r ON r.payment_id = p.id
         WHERE p.source = $1::payment_source AND p.ref = $2
         LIMIT 1`,
        [source, ref]
      );
      return mapRow(rows[0] || null);
    },

    async insertPayment(tx, payload) {
      const { rows } = await query(
        tx || db,
        `INSERT INTO payments
           (fee_id, source, ref, amount_paise, received_on, excess, collected_by, entered_by, order_id, qr_proof_id)
         VALUES
           ($1, $2::payment_source, $3, $4, $5::date, $6, $7, $8, $9, $10)
         RETURNING id, fee_id, source, ref, amount_paise, received_on, excess`,
        [
          payload.feeId,
          payload.source,
          payload.ref,
          payload.amountPaise,
          payload.receivedOn,
          payload.excess,
          payload.collectedBy || null,
          payload.enteredBy || null,
          payload.orderId || null,
          payload.qrProofId || null,
        ]
      );
      return mapRow(rows[0]);
    },

    async updateFeeSettlement(tx, feeId, { paidPaise, status }) {
      const { rows } = await query(
        tx || db,
        `UPDATE fees
         SET paid_paise = $2, status = $3::fee_status, updated_at = NOW()
         WHERE id = $1
         RETURNING id, student_id, amount_paise, paid_paise, status`,
        [feeId, paidPaise, status]
      );
      return mapRow(rows[0]);
    },

    async setFeeStatus(tx, feeId, status) {
      await query(tx || db, `UPDATE fees SET status = $2::fee_status, updated_at = NOW() WHERE id = $1`, [
        feeId,
        status,
      ]);
    },

    async nextReceiptNo(tx, fy) {
      await query(tx || db, `INSERT INTO receipt_sequences (fy, last_no) VALUES ($1, 0) ON CONFLICT (fy) DO NOTHING`, [
        fy,
      ]);
      const { rows } = await query(
        tx || db,
        `UPDATE receipt_sequences SET last_no = last_no + 1 WHERE fy = $1 RETURNING last_no`,
        [fy]
      );
      return `BLS/${fy}/${String(rows[0].last_no).padStart(4, '0')}`;
    },

    async insertReceipt(tx, { no, paymentId, studentId }) {
      const { rows } = await query(
        tx || db,
        `INSERT INTO receipts (no, payment_id, student_id)
         VALUES ($1, $2, $3)
         RETURNING id, no, payment_id, student_id, issued_at`,
        [no, paymentId, studentId]
      );
      return mapRow(rows[0]);
    },

    async writeAuditLog(tx, { actorId, action, entity, entityId, meta }) {
      await query(
        tx || db,
        `INSERT INTO audit_log (actor_id, action, entity, entity_id, meta)
         VALUES ($1, $2, $3, $4, $5::jsonb)`,
        [actorId || null, action, entity, String(entityId), meta ? JSON.stringify(meta) : null]
      );
    },
  };
}

export const feesRepository = createFeesRepository();

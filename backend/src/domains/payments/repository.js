import { query } from '../../shared/db/query.js';
import { mapRow } from '../../shared/db/mapRow.js';

export function createPaymentsRepository(db = null) {
  return {
    async createOrder({ feeId, provider, providerOrderId, amountPaise, createdBy }) {
      const { rows } = await query(
        db,
        `INSERT INTO payment_orders (fee_id, provider, provider_order_id, amount_paise, status, created_by)
         VALUES ($1, $2, $3, $4, 'created', $5)
         RETURNING id, fee_id, provider, provider_order_id, amount_paise, status, created_at`,
        [feeId, provider, providerOrderId, amountPaise, createdBy]
      );
      return mapRow(rows[0]);
    },

    async findOrderById(id) {
      const { rows } = await query(
        db,
        `SELECT id, fee_id, provider, provider_order_id, amount_paise, status, failure_reason, created_at, updated_at
         FROM payment_orders
         WHERE id = $1
         LIMIT 1`,
        [id]
      );
      return mapRow(rows[0] || null);
    },

    async findOrderByProviderOrderId(providerOrderId, tx = db) {
      const { rows } = await query(
        tx,
        `SELECT id, fee_id, provider, provider_order_id, amount_paise, status, created_by
         FROM payment_orders
         WHERE provider_order_id = $1
         LIMIT 1`,
        [providerOrderId]
      );
      return mapRow(rows[0] || null);
    },

    async updateOrderStatus(tx, id, status, failureReason = null) {
      const { rows } = await query(
        tx || db,
        `UPDATE payment_orders
         SET status = $2::order_status, failure_reason = $3, updated_at = NOW()
         WHERE id = $1
         RETURNING id, fee_id, status`,
        [id, status, failureReason]
      );
      return mapRow(rows[0] || null);
    },
  };
}

export const paymentsRepository = createPaymentsRepository();

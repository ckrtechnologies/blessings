import { Conflict, NotFound, Unprocessable } from '../../shared/errors/index.js';
import { randomUuid } from '../../shared/utils/crypto.js';
import { feesService as defaultFeesService } from '../fees/service.js';
import { paymentsRepository } from './repository.js';

export function createPaymentsService(repo = paymentsRepository, { feesService = defaultFeesService } = {}) {
  return {
    async createOrder({ feeId, provider, user }) {
      const fee = await feesService.lockFee(feeId);
      if (!fee) {
        throw new NotFound('NOT_FOUND', 'Fee record not found');
      }

      const balancePaise = Math.max(0, Number(fee.amountPaise) - Number(fee.paidPaise || 0));
      if (balancePaise <= 0) {
        throw new Conflict('ALREADY_PAID', 'This fee is already paid in full');
      }

      const providerOrderId = `order_${randomUuid().replace(/-/g, '').slice(0, 14)}`;
      return repo.createOrder({
        feeId,
        provider,
        providerOrderId,
        amountPaise: balancePaise,
        createdBy: user.id,
      });
    },

    async getOrder(id) {
      const order = await repo.findOrderById(id);
      if (!order) {
        throw new NotFound('NOT_FOUND', 'Payment order not found');
      }
      return order;
    },

    async recordOfflinePayment({ input, user }) {
      if (['cheque', 'transfer', 'upi_qr'].includes(input.source) && !input.reference) {
        throw new Unprocessable('VALIDATION_ERROR', 'Validation failed', {
          reference: 'Reference / UTR number is required for UPI-QR, cheque, or bank transfer',
        });
      }

      const fee = await feesService.lockFee(input.feeId);
      if (!fee) {
        throw new NotFound('NOT_FOUND', 'Fee record not found');
      }

      const balancePaise = Math.max(0, Number(fee.amountPaise) - Number(fee.paidPaise || 0));
      if (balancePaise > 0 && input.amountPaise > balancePaise) {
        throw new Unprocessable(
          'AMOUNT_EXCEEDS_BALANCE',
          `Amount exceeds remaining fee balance (${balancePaise} paise)`
        );
      }

      const ref =
        input.source === 'cash'
          ? input.registerRef || `CASH-${input.receivedOn.replace(/-/g, '')}-${randomUuid().slice(0, 6).toUpperCase()}`
          : input.reference;
      try {
        const result = await feesService.settleFee({
          feeId: input.feeId,
          source: input.source,
          ref,
          amountPaise: input.amountPaise,
          receivedOn: input.receivedOn,
          enteredBy: user.id,
          collectedBy: input.collectedBy ?? user.id,
        });
        if (result?.idempotentReplay) {
          throw new Conflict(
            'DUPLICATE_REF',
            `This reference / UTR is already used on receipt ${result.receiptNo || ''}`.trim()
          );
        }
        return result;
      } catch (err) {
        if (err?.code === '23505') {
          throw new Conflict('DUPLICATE_REF', 'This payment reference has already been used');
        }
        throw err;
      }
    },
  };
}

export const paymentsService = createPaymentsService();

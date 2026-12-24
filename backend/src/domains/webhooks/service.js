import crypto from 'node:crypto';
import { integrationConfig } from '../../config/secrets.js';
import { withTx } from '../../shared/db/withTx.js';
import { Unauthorized } from '../../shared/errors/index.js';
import { todayIST } from '../../shared/utils/dates.js';
import { feesService as defaultFeesService } from '../fees/service.js';
import { paymentsRepository as defaultPaymentsRepo } from '../payments/repository.js';
import { webhooksRepository } from './repository.js';

export function verifyRazorpaySignature(rawBodyBuffer, signatureHeader, secret) {
  if (!signatureHeader || !rawBodyBuffer) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBodyBuffer).digest('hex');
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(String(signatureHeader), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function createWebhooksService(
  repo = webhooksRepository,
  {
    feesService = defaultFeesService,
    paymentsRepo = defaultPaymentsRepo,
    runInTx = withTx,
  } = {}
) {
  return {
    async handleRazorpay({ rawBody, signature, eventIdHeader }) {
      const valid = verifyRazorpaySignature(
        rawBody,
        signature,
        integrationConfig.razorpayWebhookSecret
      );
      if (!valid) {
        throw new Unauthorized('INVALID_SIGNATURE', 'Webhook signature verification failed');
      }

      const payload = JSON.parse(rawBody.toString('utf8'));
      const eventId = eventIdHeader || payload.id || payload.payload?.payment?.entity?.id;
      const eventType = payload.event || 'payment.captured';

      const existing = await repo.findEvent('razorpay', String(eventId));
      if (existing) {
        return { received: true, duplicate: true };
      }

      return runInTx(async (tx) => {
        const stored = await repo.insertEvent(tx, {
          provider: 'razorpay',
          eventId: String(eventId),
          type: eventType,
          payload,
        });

        const paymentEntity = payload.payload?.payment?.entity;
        if (eventType === 'payment.captured' && paymentEntity) {
          const order = await paymentsRepo.findOrderByProviderOrderId(paymentEntity.order_id, tx);
          if (order) {
            await paymentsRepo.updateOrderStatus(tx, order.id, 'captured');
            await feesService.settleFeeInTx(tx, {
              feeId: order.feeId,
              source: 'gateway',
              ref: paymentEntity.id,
              amountPaise: Number(paymentEntity.amount),
              receivedOn: todayIST(),
              enteredBy: null,
              collectedBy: null,
              orderId: order.id,
            });
          }
        }

        await repo.markProcessed(tx, stored.id);
        return { received: true, duplicate: false };
      });
    },
  };
}

export const webhooksService = createWebhooksService();

import { respond } from '../../shared/http/respond.js';
import { webhooksService } from './service.js';

export function createWebhooksController(service = webhooksService) {
  return {
    async razorpay(req, res) {
      const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body || {}));
      const result = await service.handleRazorpay({
        rawBody,
        signature: req.headers['x-razorpay-signature'],
        eventIdHeader: req.headers['x-razorpay-event-id'],
      });
      return respond.ok(res, result);
    },
  };
}

export const webhooksController = createWebhooksController();

import { respond } from '../../shared/http/respond.js';
import { paymentsService } from './service.js';

export function createPaymentsController(service = paymentsService) {
  return {
    async createOrder(req, res) {
      const order = await service.createOrder({
        ...req.validated.body,
        user: req.user,
      });
      return respond.created(res, order);
    },

    async getOrder(req, res) {
      return respond.ok(res, await service.getOrder(req.validated.params.id));
    },

    async offlinePayment(req, res) {
      const result = await service.recordOfflinePayment({
        input: req.validated.body,
        user: req.user,
      });
      return respond.created(res, result);
    },
  };
}

export const paymentsController = createPaymentsController();

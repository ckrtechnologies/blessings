import { respond } from '../../shared/http/respond.js';
import { qrService } from './service.js';

export function createQrController(service = qrService) {
  return {
    async list(req, res) {
      return respond.ok(res, await service.listProofs(req.validated.query.status));
    },

    async submit(req, res) {
      const created = await service.submitProof({
        input: req.validated.body,
        user: req.user,
      });
      return respond.created(res, created);
    },

    async verify(req, res) {
      const result = await service.verifyProof({
        id: req.validated.params.id,
        user: req.user,
      });
      return respond.ok(res, result);
    },

    async reject(req, res) {
      const result = await service.rejectProof({
        id: req.validated.params.id,
        reason: req.validated.body.reason,
        user: req.user,
      });
      return respond.ok(res, result);
    },
  };
}

export const qrController = createQrController();

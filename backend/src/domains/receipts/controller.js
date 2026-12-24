import { respond } from '../../shared/http/respond.js';
import { receiptsService } from './service.js';

export function createReceiptsController(service = receiptsService) {
  return {
    async list(req, res) {
      return respond.ok(res, await service.listReceipts(req.validated.query));
    },

    async pdf(req, res) {
      const { receipt, buffer } = await service.getReceiptPdf({
        id: req.validated.params.id,
        user: req.user,
      });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${receipt.no.replace(/\//g, '-')}.pdf"`
      );
      return res.send(buffer);
    },
  };
}

export const receiptsController = createReceiptsController();

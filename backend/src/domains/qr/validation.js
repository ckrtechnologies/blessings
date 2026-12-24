import { z } from '../../shared/docs/zod.js';
import { QrProofEntity, QrStatusEnum } from '../../models/index.js';

export const qrProofIdParams = z.object({
  id: z.string().uuid('Invalid QR proof ID'),
});

export const listQrQuery = z.object({
  status: QrStatusEnum.optional(),
});

export const submitQrBody = z.object({
  feeId: z.string().uuid(),
  utr: z.string().regex(/^\d{12}$/, 'UTR must be a 12-digit number'),
  amountPaise: z.number().int().positive(),
  paidOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD'),
  upiApp: z.string().trim().max(60).optional().nullable(),
  fileId: z.string().uuid(),
});

export const rejectQrBody = z.object({
  reason: z.string().trim().min(3, 'Rejection reason is required').max(300),
});

export const CreateQrProofADO = QrProofEntity.omit({ id: true, code: true, reason: true });

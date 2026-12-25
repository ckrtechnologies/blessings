import { z } from '../../shared/docs/zod.js';

export const orderIdParams = z.object({
  id: z.string().uuid('Invalid order ID'),
});

export const createOrderBody = z.object({
  feeId: z.string().uuid('Invalid fee ID'),
  provider: z.enum(['razorpay', 'cashfree']).optional().default('razorpay'),
});

export const offlinePaymentBody = z.object({
  feeId: z.string().uuid('Invalid fee ID'),
  source: z.enum(['cash', 'upi_qr', 'cheque', 'transfer']),
  amountPaise: z.number().int().positive(),
  receivedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD'),
  registerRef: z.string().trim().max(80).optional().nullable(),
  collectedBy: z.string().uuid().optional().nullable(),
  reference: z.string().trim().max(120).optional().nullable(),
});

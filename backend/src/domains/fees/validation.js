import { z } from '../../shared/docs/zod.js';
import { FeeStatusEnum, PaymentSourceEnum } from '../../models/index.js';

export const feeIdParams = z.object({
  id: z.string().uuid('Invalid fee ID'),
});

export const studentIdParams = z.object({
  id: z.string().uuid('Invalid student ID'),
});

export const listDuesQuery = z.object({
  filter: FeeStatusEnum.optional(),
});

export const putFeeSlabsBody = z.object({
  effectiveFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD'),
  slabs: z
    .array(
      z.object({
        hours: z.number().min(0.5).max(8),
        monthlyPaise: z.number().int().positive(),
      })
    )
    .min(1),
});

export const runMonthlyFeesBody = z.object({
  month: z.string().regex(/^\d{4}-\d{2}-01$/, 'Use YYYY-MM-01'),
});

export const SettleFeeInputADO = z.object({
  feeId: z.string().uuid(),
  source: PaymentSourceEnum,
  ref: z.string().min(1),
  amountPaise: z.number().int().positive(),
  receivedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  enteredBy: z.string().uuid().nullable(),
  collectedBy: z.string().uuid().nullable(),
  orderId: z.string().uuid().nullable().optional(),
  qrProofId: z.string().uuid().nullable().optional(),
});

import { z } from '../shared/docs/zod.js';

export const FeeStatusEnum = z.enum([
  'due',
  'overdue',
  'awaiting_verification',
  'part_paid',
  'paid',
]);

export const PaymentSourceEnum = z.enum(['gateway', 'upi_qr', 'cash', 'cheque', 'transfer']);
export const QrStatusEnum = z.enum(['pending', 'verified', 'rejected']);
export const OrderStatusEnum = z.enum(['created', 'pending', 'captured', 'failed']);

export const FeeEntity = z.object({
  id: z.string().uuid(),
  student_id: z.string().uuid(),
  month: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  slab_hours: z.number().min(1).max(6),
  slab_paise: z.number().int().positive(),
  discount_paise: z.number().int().min(0),
  credit_applied_paise: z.number().int().min(0),
  amount_paise: z.number().int().min(0),
  due_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  prorata_note: z.string().nullable(),
  status: FeeStatusEnum,
  paid_paise: z.number().int().min(0),
});

export const PaymentEntity = z.object({
  id: z.string().uuid(),
  fee_id: z.string().uuid(),
  source: PaymentSourceEnum,
  ref: z.string().min(1),
  amount_paise: z.number().int().positive(),
  received_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  excess: z.boolean(),
  collected_by: z.string().uuid().nullable(),
  entered_by: z.string().uuid().nullable(),
  order_id: z.string().uuid().nullable(),
  qr_proof_id: z.string().uuid().nullable(),
});

export const QrProofEntity = z.object({
  id: z.string().uuid(),
  code: z.string(),
  fee_id: z.string().uuid(),
  utr: z.string().regex(/^\d{12}$/, 'UTR must be 12 digits'),
  amount_paise: z.number().int().positive(),
  paid_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  upi_app: z.string().max(60).nullable(),
  file_id: z.string().uuid(),
  status: QrStatusEnum,
  reason: z.string().max(300).nullable(),
  uploaded_by: z.string().uuid(),
});

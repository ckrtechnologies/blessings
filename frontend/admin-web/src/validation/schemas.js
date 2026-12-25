import { z } from 'zod';

// Synced 1:1 with backend/src/models/* and backend/src/domains/*/validation.js

export const UserRoleEnum = z.enum(['super_admin', 'admin', 'front_desk', 'therapist', 'parent']);
export const AdminAccessEnum = z.enum(['full', 'fees_reports']);
export const UserStatusEnum = z.enum(['active', 'inactive']);
export const FeeStatusEnum = z.enum(['due', 'overdue', 'awaiting_verification', 'part_paid', 'paid']);
export const PaymentSourceEnum = z.enum(['gateway', 'upi_qr', 'cash', 'cheque', 'transfer']);
export const QrStatusEnum = z.enum(['pending', 'verified', 'rejected']);
export const EnquiryStageEnum = z.enum(['new', 'contacted', 'appt_booked', 'visited', 'admitted', 'lost']);

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD date');
const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM (24h)');
const indianMobile = z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile');
const uuidStr = z.string().uuid('Invalid ID');

export const LoginSchema = z.object({
  mobile: indianMobile,
  password: z.string().min(4, 'Password is required'),
});

export const OfflinePaymentSchema = z
  .object({
    feeId: uuidStr,
    source: z.enum(['cash', 'upi_qr', 'cheque', 'transfer']),
    amountPaise: z.number().int().positive('Amount must be greater than ₹0'),
    receivedOn: isoDate,
    registerRef: z.string().trim().max(80).optional().nullable(),
    collectedBy: uuidStr.optional().nullable(),
    reference: z.string().trim().max(120).optional().nullable(),
  })
  .superRefine((val, ctx) => {
    if (['upi_qr', 'cheque', 'transfer'].includes(val.source) && !val.reference?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['reference'],
        message: 'Reference / UTR number is required for UPI-QR, cheque, or bank transfer',
      });
    }
  });

export const CreateOrderSchema = z.object({
  feeId: uuidStr,
  provider: z.enum(['razorpay', 'cashfree']).default('razorpay'),
});

export const RejectQrSchema = z.object({
  reason: z.string().trim().min(3, 'Enter a short rejection reason').max(300),
});

export const FeeSlabsSchema = z.object({
  effectiveFrom: isoDate,
  slabs: z
    .array(
      z.object({
        hours: z.number().min(1).max(6),
        monthlyPaise: z.number().int().positive('Slab fee must be positive'),
      })
    )
    .min(1, 'At least one slab is required'),
});

export const HolidaySchema = z.object({
  date: isoDate,
  name: z.string().trim().min(2, 'Holiday name is required').max(120),
});

export const OwnerAvailabilitySchema = z.object({
  opdDays: z.array(z.number().int().min(0).max(6)),
  opdStart: hhmm,
  opdEnd: hhmm,
  opdSlotMinutes: z.number().int().min(15).max(120),
  ptmDays: z.array(z.number().int().min(0).max(6)),
  ptmStart: hhmm,
  ptmEnd: hhmm,
  ptmSlotMinutes: z.number().int().min(15).max(120),
});

export const LeaveDecisionSchema = z.object({
  decision: z.enum(['approved', 'rejected']),
  note: z.string().trim().max(300).optional().nullable(),
});

export const CreateUserSchema = z.object({
  role: UserRoleEnum,
  adminAccess: AdminAccessEnum.optional().nullable(),
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  mobile: indianMobile,
  email: z.string().trim().email('Invalid email').optional().nullable().or(z.literal('')),
  speciality: z.string().trim().max(80).optional().nullable(),
  shift: z.string().trim().max(60).optional().nullable(),
  empCode: z.string().trim().max(40).optional().nullable(),
});

export const UpdateUserSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  mobile: indianMobile.optional(),
  email: z.string().trim().email('Invalid email').optional().nullable().or(z.literal('')),
  status: UserStatusEnum.optional(),
  adminAccess: AdminAccessEnum.optional().nullable(),
  speciality: z.string().trim().max(80).optional().nullable(),
  shift: z.string().trim().max(60).optional().nullable(),
  empCode: z.string().trim().max(40).optional().nullable(),
});

export const SettingsSchema = z.object({
  centreName: z.string().trim().min(2).max(160),
  address: z.string().trim().max(300).optional().nullable(),
  phone: z.string().trim().max(40).optional().nullable(),
  receiptPrefix: z.string().trim().min(1).max(20),
  receiptFooter: z.string().trim().max(300).optional().nullable(),
  upiId: z.string().trim().max(120).optional().nullable(),
  upiName: z.string().trim().max(120).optional().nullable(),
  youtubeChannelId: z.string().trim().max(120).optional().nullable(),
});

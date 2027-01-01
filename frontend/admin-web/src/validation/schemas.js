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
        hours: z.number().min(0.5, 'Minimum 0.5 hr/day').max(8, 'Maximum 8 hrs/day'),
        monthlyPaise: z.number().int().positive('Slab fee must be positive'),
      })
    )
    .min(1, 'At least one slab is required'),
});

export const HolidaySchema = z.object({
  holidayDate: isoDate,
  name: z.string().trim().min(2, 'Holiday name is required').max(120),
  category: z.string().trim().max(60).optional().default('Festival'),
  appliesTo: z.string().trim().max(80).optional().default('All (Centre Closed)'),
  note: z.string().trim().max(250).optional().nullable(),
});

export const OwnerAvailabilitySchema = z.object({
  kind: z.enum(['opd', 'ptm']),
  weekdays: z.array(z.number().int().min(1).max(7)).min(1, 'Select at least one weekday'),
  slots: z.array(hhmm).min(1, 'Select at least one slot'),
});

export const LeaveDecisionSchema = z.object({
  decision: z.enum(['approved', 'rejected']),
  note: z.string().trim().max(300).optional().nullable(),
});

export const CreateUserSchema = z.object({
  role: z.enum(['admin', 'front_desk', 'therapist']),
  adminAccess: AdminAccessEnum.optional().nullable(),
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  mobile: indianMobile,
  email: z.string().trim().email('Invalid email').optional().nullable().or(z.literal('')),
  speciality: z.string().trim().max(120).optional().nullable(),
  shift: z.string().trim().max(60).optional().nullable(),
  empCode: z.string().trim().max(40).optional().nullable(),
  employmentMeta: z.record(z.any()).optional().nullable(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
});

export const UpdateUserSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  email: z.string().trim().email('Invalid email').optional().nullable().or(z.literal('')),
  status: UserStatusEnum.optional(),
  adminAccess: AdminAccessEnum.optional().nullable(),
  speciality: z.string().trim().max(120).optional().nullable(),
  shift: z.string().trim().max(60).optional().nullable(),
  empCode: z.string().trim().max(40).optional().nullable(),
  employmentMeta: z.record(z.any()).optional().nullable(),
});

export const ResetPasswordSchema = z.object({
  newPassword: z.string().min(8, 'Password must be at least 8 characters').max(100),
});

export const CreateTherapyTypeSchema = z.object({
  name: z.string().trim().min(2, 'Therapy name is required').max(100),
  short: z.string().trim().min(2, 'Short code is required').max(20),
});

export const LeavePolicySchema = z.object({
  lateAfter: hhmm.optional(),
  types: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(30),
        name: z.string().trim().min(2, 'Leave type name required').max(80),
        daysPerYear: z.number().min(0).max(365),
        noticeDays: z.number().int().min(0).max(90).default(0),
        carryForwardDays: z.number().min(0).max(90).default(0),
        halfDayAllowed: z.boolean().default(false),
        ruleNote: z.string().trim().max(300).optional().nullable(),
        active: z.boolean().default(true),
      })
    )
    .min(1, 'At least one leave type is required'),
});

export const EnquiryStatusEnum = z.enum(['new', 'follow_up', 'appt_booked', 'visited', 'admitted', 'not_interested']);
export const ParentRelationEnum = z.enum(['mother', 'father', 'guardian']);
export const GenderEnum = z.enum(['boy', 'girl', 'other']);
export const StudentStatusEnum = z.enum(['active', 'paused', 'discharged']);

export const CreateEnquirySchema = z.object({
  childName: z.string().trim().min(2, 'Child name must be at least 2 characters').max(120),
  childAge: z.number().int().min(0, 'Age must be 0 or above').max(25, 'Age must be 25 or below'),
  parentName: z.string().trim().min(2, 'Parent name must be at least 2 characters').max(120),
  mobile: indianMobile,
  concern: z.string().trim().min(2, 'Enter primary concern').max(500),
  source: z.string().trim().min(2).max(80).default('walk_in'),
  notes: z.string().trim().max(1000).optional().nullable(),
  followUpOn: isoDate.optional().nullable().or(z.literal('')),
});

export const AdmitStudentSchema = z.object({
  fromEnquiryId: uuidStr.optional().nullable(),
  child: z.object({
    name: z.string().trim().min(2, 'Student name is required').max(120),
    dob: isoDate,
    gender: GenderEnum,
    address: z.string().trim().max(300).optional().nullable(),
  }),
  login: z.object({
    name: z.string().trim().min(2, 'Parent name is required').max(120).optional(),
    relation: ParentRelationEnum,
    mobile: indianMobile,
    email: z.string().trim().email('Invalid email').optional().nullable().or(z.literal('')),
  }),
  enrolments: z
    .array(
      z.object({
        therapyTypeId: uuidStr,
        therapistId: uuidStr,
      })
    )
    .default([]),
  plan: z.object({
    hoursPerDay: z.number().min(1).max(6),
    discountPaise: z.number().int().min(0, 'Discount cannot be negative').default(0),
    joinedOn: isoDate.optional(),
  }),
});

export const UpdateStudentSchema = z.object({
  name: z.string().trim().min(2, 'Student name is required').max(120),
  dob: isoDate.optional(),
  gender: GenderEnum.optional(),
  address: z.string().trim().max(300).optional().nullable(),
  hoursPerDay: z.number().min(1).max(6).optional(),
  discountPaise: z.number().int().min(0, 'Discount cannot be negative').optional(),
  status: StudentStatusEnum.optional(),
  joinedOn: isoDate.optional(),
});

export const SettingsSchema = z.object({
  centre_name: z.string().trim().min(2, 'Centre name is required').max(150),
  centre_city: z.string().trim().max(120).optional(),
  centre_phone: z.string().trim().min(10, 'Enter valid phone').max(20).optional().or(z.literal('')),
  centre_address: z.string().trim().max(300).optional(),
  upi_id: z.string().trim().max(120).optional(),
  upi_name: z.string().trim().max(120).optional(),
});

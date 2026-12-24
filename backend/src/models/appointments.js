import { z } from '../shared/docs/zod.js';

export const AppointmentKindEnum = z.enum(['opd', 'ptm']);

export const AppointmentStatusEnum = z.enum([
  'booked',
  'arrived',
  'attended',
  'joined',
  'not_interested',
  'no_show',
  'cancelled',
]);

export const OwnerAppointmentEntity = z.object({
  id: z.string().uuid(),
  code: z.string(),
  kind: AppointmentKindEnum,
  enquiry_id: z.string().uuid().nullable(),
  student_id: z.string().uuid().nullable(),
  starts_at: z.string().datetime({ offset: true }),
  minutes: z.number().int().min(15).max(120),
  status: AppointmentStatusEnum,
  note: z.string().max(500).nullable(),
  booked_by: z.string().uuid().nullable(),
  outcome_by: z.string().uuid().nullable(),
});

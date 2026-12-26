import { z } from '../../shared/docs/zod.js';
import { AppointmentKindEnum, AppointmentStatusEnum, OwnerAppointmentEntity } from '../../models/index.js';

export const appointmentIdParams = z.object({
  id: z.string().uuid('Invalid appointment ID'),
});

export const enquiryIdParams = z.object({
  id: z.string().uuid('Invalid enquiry ID'),
});

export const ownerSlotsQuery = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD'),
  kind: AppointmentKindEnum.optional().default('opd'),
});

export const bookEnquiryApptBody = z.object({
  startsAt: z.string().datetime({ offset: true }),
  minutes: z.number().int().min(15).max(180).optional().default(30),
  note: z.string().trim().max(500).optional().nullable(),
});

export const bookPtmBody = z.object({
  studentId: z.string().uuid('Invalid student ID'),
  startsAt: z.string().datetime({ offset: true }),
  minutes: z.number().int().min(15).max(180).optional().default(30),
  note: z.string().trim().max(500).optional().nullable(),
});

export const listAppointmentsQuery = z.object({
  from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  kind: AppointmentKindEnum.optional(),
});

export const patchAppointmentBody = z.object({
  action: z.enum(['reschedule']).optional(),
  startsAt: z.string().datetime({ offset: true }).optional(),
  status: AppointmentStatusEnum.optional(),
  note: z.string().trim().max(500).optional().nullable(),
});

export const CreateAppointmentADO = OwnerAppointmentEntity.omit({
  id: true,
  code: true,
  outcome_by: true,
});

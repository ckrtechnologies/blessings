import { z } from '../shared/docs/zod.js';

export const EnquiryStatusEnum = z.enum(['new', 'follow_up', 'appointment_booked', 'converted', 'not_interested']);

export const IntakeStatusEnum = z.enum(['not_started', 'link_sent', 'filled_link', 'filled_paper']);

export const EnquiryEntity = z.object({
  id: z.string().uuid(),
  code: z.string(),
  child_name: z.string().min(2).max(120),
  child_age: z.number().int().min(0).max(25),
  parent_name: z.string().min(2).max(120),
  mobile: z.string().regex(/^[6-9]\d{9}$/),
  concern: z.string().min(2).max(500),
  source: z.string().min(2).max(80),
  notes: z.string().max(1000).nullable(),
  status: EnquiryStatusEnum,
  follow_up_on: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable(),
  intake_status: IntakeStatusEnum,
  student_id: z.string().uuid().nullable(),
  logged_by: z.string().uuid().nullable(),
});

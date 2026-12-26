import { z } from '../shared/docs/zod.js';

export const TimetableSlotEntity = z.object({
  id: z.string().uuid(),
  student_id: z.string().uuid(),
  enrolment_id: z.string().uuid(),
  therapist_id: z.string().uuid(),
  weekday: z.number().int().min(1).max(6),
  start_at: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  end_at: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  room: z.string().max(80).nullable(),
  note: z.string().max(500).nullable().optional(),
  valid_from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  valid_to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable(),
  created_by: z.string().uuid(),
});

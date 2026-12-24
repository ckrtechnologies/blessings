import { z } from '../shared/docs/zod.js';

export const SessionMarkEnum = z.enum(['attended', 'absent', 'cancelled']);

export const SessionAttendanceEntity = z.object({
  id: z.string().uuid(),
  slot_id: z.string().uuid(),
  session_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  student_id: z.string().uuid(),
  therapist_id: z.string().uuid(),
  mark: SessionMarkEnum,
  hours: z.number().min(0).max(6),
  marked_by: z.string().uuid(),
});

export const StaffAttendanceEntity = z.object({
  id: z.string().uuid(),
  user_id: z.string().uuid(),
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  check_in_at: z.date().nullable(),
  check_out_at: z.date().nullable(),
  late: z.boolean(),
});

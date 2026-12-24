import { z } from '../shared/docs/zod.js';

export const LeaveStatusEnum = z.enum(['pending', 'approved', 'rejected', 'cancelled']);

export const VideoEntity = z.object({
  id: z.string().uuid(),
  youtube_id: z.string().min(3),
  title: z.string().min(1),
  description: z.string().nullable(),
  thumbnail_url: z.string().nullable(),
  duration_sec: z.number().int().nullable(),
  is_short: z.boolean(),
  published_at: z.date(),
  topic: z.string().nullable(),
  pinned: z.boolean(),
  hidden: z.boolean(),
});

export const LeaveTypeEntity = z.object({
  id: z.string().min(1).max(30),
  name: z.string().min(2).max(80),
  days_per_year: z.number().min(0).max(365),
  notice_days: z.number().int().min(0).max(90),
  carry_forward_days: z.number().min(0).max(90),
  half_day_allowed: z.boolean(),
  rule_note: z.string().max(300).nullable(),
  active: z.boolean(),
});

export const LeaveRequestEntity = z.object({
  id: z.string().uuid(),
  code: z.string(),
  user_id: z.string().uuid(),
  leave_type_id: z.string(),
  from_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  to_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  days: z.number().positive(),
  reason: z.string().min(2).max(500),
  status: LeaveStatusEnum,
});

import { z } from '../../shared/docs/zod.js';
import { TimetableSlotEntity } from '../../models/index.js';

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;
const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const slotIdParams = z.object({
  id: z.string().uuid('Invalid slot ID'),
});

export const listTimetableQuery = z.object({
  weekday: z.coerce.number().int().min(1).max(6).optional(),
  studentId: z.string().uuid().optional(),
  therapistId: z.string().uuid().optional(),
  on: z.string().regex(dateRegex, 'Use YYYY-MM-DD').optional(),
  from: z.string().regex(dateRegex, 'Use YYYY-MM-DD').optional(),
  to: z.string().regex(dateRegex, 'Use YYYY-MM-DD').optional(),
});

export const createSlotsBody = z.object({
  studentId: z.string().uuid(),
  enrolmentId: z.string().uuid(),
  weekdays: z.array(z.number().int().min(1).max(6)).min(1),
  startAt: z.string().regex(timeRegex, 'Use HH:MM (24h)'),
  hours: z
    .number()
    .min(0.25, 'Minimum session duration is 15 minutes')
    .max(6, 'Maximum session duration is 6 hours'),
  room: z.string().trim().max(80).optional().nullable(),
  note: z.string().trim().max(500).optional().nullable(),
  validFrom: z.string().regex(dateRegex, 'Use YYYY-MM-DD'),
  validTo: z.string().regex(dateRegex, 'Use YYYY-MM-DD').optional().nullable(),
});

export const patchSlotBody = z.object({
  fromDate: z.string().regex(dateRegex, 'Use YYYY-MM-DD'),
  weekday: z.number().int().min(1).max(6).optional(),
  startAt: z.string().regex(timeRegex, 'Use HH:MM (24h)').optional(),
  hours: z
    .number()
    .min(0.25, 'Minimum session duration is 15 minutes')
    .max(6, 'Maximum session duration is 6 hours')
    .optional(),
  therapistId: z.string().uuid().optional(),
  room: z.string().trim().max(80).optional().nullable(),
  note: z.string().trim().max(500).optional().nullable(),
  cancel: z.boolean().optional(),
});

export const CreateTimetableSlotADO = TimetableSlotEntity.omit({ id: true });

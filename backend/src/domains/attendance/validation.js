import { z } from '../../shared/docs/zod.js';
import { SessionAttendanceEntity, SessionMarkEnum } from '../../models/index.js';

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
const monthRegex = /^\d{4}-\d{2}$/;

export const attendanceIdParams = z.object({
  id: z.string().uuid('Invalid attendance ID'),
});

export const studentIdParams = z.object({
  id: z.string().uuid('Invalid student ID'),
});

export const monthQuery = z.object({
  month: z.string().regex(monthRegex, 'Use YYYY-MM').optional(),
});

export const markAttendanceBody = z.object({
  slotId: z.string().uuid(),
  sessionDate: z.string().regex(dateRegex, 'Use YYYY-MM-DD'),
  mark: SessionMarkEnum,
  hours: z
    .number()
    .min(0)
    .max(6)
    .refine((v) => (v * 2) % 1 === 0, 'Hours must be in 0.5 increments'),
});

export const updateAttendanceBody = z.object({
  mark: SessionMarkEnum,
  hours: z
    .number()
    .min(0)
    .max(6)
    .refine((v) => (v * 2) % 1 === 0, 'Hours must be in 0.5 increments'),
});

export const CreateSessionAttendanceADO = SessionAttendanceEntity.omit({ id: true });

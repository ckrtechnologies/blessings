import { z } from '../../shared/docs/zod.js';
import { LeaveRequestEntity, LeaveStatusEnum } from '../../models/index.js';

export const staffMonthQuery = z.object({
  month: z
    .string()
    .regex(/^\d{4}-\d{2}$/, 'Use YYYY-MM')
    .optional(),
});

export const staffBoardQuery = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')
    .optional(),
});

export const leaveIdParams = z.object({
  id: z.string().uuid('Invalid leave request ID'),
});

export const listLeaveQuery = z.object({
  status: LeaveStatusEnum.optional(),
});

export const applyLeaveBody = z.object({
  leaveTypeId: z.string().trim().min(1).max(30),
  fromDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD'),
  toDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD'),
  halfDay: z.boolean().optional().default(false),
  reason: z.string().trim().min(3).max(500),
});

export const decideLeaveBody = z.object({
  decision: z.enum(['approved', 'rejected']),
  note: z.string().trim().max(300).optional().nullable(),
});

export const putLeavePolicyBody = z.object({
  lateAfter: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
    .optional(),
  types: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(30),
        name: z.string().trim().min(2).max(80),
        daysPerYear: z.number().min(0).max(365),
        noticeDays: z.number().int().min(0).max(90).default(0),
        carryForwardDays: z.number().min(0).max(90).default(0),
        halfDayAllowed: z.boolean().default(false),
        ruleNote: z.string().trim().max(300).optional().nullable(),
        active: z.boolean().default(true),
      })
    )
    .min(1),
});

export const CreateLeaveRequestADO = LeaveRequestEntity.omit({ id: true, code: true });

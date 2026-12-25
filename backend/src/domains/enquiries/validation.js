import { z } from '../../shared/docs/zod.js';
import { EnquiryEntity, EnquiryStatusEnum } from '../../models/index.js';

const mobileRegex = /^[6-9]\d{9}$/;

export const enquiryIdParams = z.object({
  id: z.string().uuid('Invalid enquiry ID'),
});

export const listEnquiriesQuery = z.object({
  status: EnquiryStatusEnum.optional(),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

export const createEnquiryBody = z.object({
  childName: z.string().trim().min(2).max(120),
  childAge: z.number().int().min(0).max(25),
  parentName: z.string().trim().min(2).max(120),
  mobile: z.string().trim().regex(mobileRegex, 'Enter a valid 10-digit Indian mobile number'),
  concern: z.string().trim().min(2).max(500),
  source: z.string().trim().min(2).max(80).default('walk_in'),
  notes: z.string().trim().max(1000).optional().nullable(),
  followUpOn: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')
    .optional()
    .nullable(),
  appointment: z
    .object({
      startsAt: z.string().datetime({ offset: true }),
    })
    .optional()
    .nullable(),
});

export const updateEnquiryBody = z.object({
  status: z.enum(['follow_up', 'not_interested']).optional(),
  followUpOn: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')
    .optional()
    .nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
});

export const CreateEnquiryADO = EnquiryEntity.omit({
  id: true,
  code: true,
  intake_status: true,
  student_id: true,
});

export const UpdateEnquiryADO = z.object({
  status: z.enum(['follow_up', 'not_interested']).nullable(),
  follow_up_on: z.string().nullable(),
  notes: z.string().max(1000).nullable(),
});

export const createInteractionBody = z.object({
  channel: z.enum(['Call', 'Walk-in', 'WhatsApp', 'Note']).default('Call'),
  note: z.string().trim().min(1, 'Interaction note is required').max(1000),
});

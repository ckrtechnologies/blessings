import { intakeSchema } from '../../shared/utils/intakeSchema.js';
import { z } from '../../shared/docs/zod.js';
import { ConsentEntity, IntakeEntity } from '../../models/index.js';

export const enquiryIdParams = z.object({
  id: z.string().uuid('Invalid enquiry ID'),
});

export const reportTargetParams = z.object({
  id: z.string().trim().min(1).max(64),
});

export const tokenParams = z.object({
  token: z.string().min(10, 'Invalid intake token'),
});

export const submitIntakeBody = intakeSchema;

export const uploadReportBody = z.object({
  fileName: z.string().trim().min(1).max(200),
  dataUrl: z.string().min(20, 'File data is required'),
});

export const CreateConsentADO = ConsentEntity.omit({ id: true });
export const UpsertIntakeADO = IntakeEntity.omit({ id: true }).extend({
  report_url: z.string().max(500).nullable().optional(),
});

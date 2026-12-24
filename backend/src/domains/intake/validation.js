import { intakeSchema } from '../../shared/utils/intakeSchema.js';
import { z } from '../../shared/docs/zod.js';
import { ConsentEntity, IntakeEntity } from '../../models/index.js';

export const enquiryIdParams = z.object({
  id: z.string().uuid('Invalid enquiry ID'),
});

export const tokenParams = z.object({
  token: z.string().min(10, 'Invalid intake token'),
});

export const submitIntakeBody = intakeSchema;

export const CreateConsentADO = ConsentEntity.omit({ id: true });
export const UpsertIntakeADO = IntakeEntity.omit({ id: true });

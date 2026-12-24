import { z } from '../shared/docs/zod.js';

export const ConsentMethodEnum = z.enum(['link', 'paper']);

export const ConsentEntity = z.object({
  id: z.string().uuid(),
  given_by_name: z.string().min(2).max(120),
  method: ConsentMethodEnum,
  text_version: z.string().min(1).max(40),
  given_at: z.date(),
  ip: z.string().nullable(),
  recorded_by: z.string().uuid().nullable(),
});

export const IntakeEntity = z.object({
  id: z.string().uuid(),
  enquiry_id: z.string().uuid().nullable(),
  student_id: z.string().uuid().nullable(),
  consent_id: z.string().uuid(),
  child_name: z.string().min(2).max(120),
  child_age: z.number().int().min(0).max(25).nullable(),
  gender: z.enum(['boy', 'girl', 'other']).nullable(),
  place: z.string().max(120).nullable(),
  weight_kg: z.number().min(1).max(150).nullable(),
  height_cm: z.number().min(20).max(220).nullable(),
  diagnosis: z.string().max(500).nullable(),
  child_aadhaar_last4: z
    .string()
    .regex(/^\d{4}$/)
    .nullable(),
  issues: z.array(z.string()),
  food_allergy_details: z.string().max(500).nullable(),
  medicines: z.string().max(500).nullable(),
  father: z.record(z.any()).nullable(),
  mother: z.record(z.any()).nullable(),
  report_file_id: z.string().uuid().nullable(),
  method: ConsentMethodEnum,
  filled_by: z.string().uuid().nullable(),
});

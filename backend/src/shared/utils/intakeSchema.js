import { z } from 'zod';

const aadhaarLast4 = z
  .string()
  .regex(/^\d{4}$/, 'Aadhaar must be last 4 digits only')
  .nullable()
  .optional();

export const intakeSchema = z.object({
  child: z.object({
    name: z.string().trim().min(1),
    age: z.number().min(1).max(25),
    gender: z.enum(['boy', 'girl', 'other']),
    place: z.string().trim().optional(),
    weightKg: z.number().positive().optional().nullable(),
    heightCm: z.number().positive().optional().nullable(),
    diagnosis: z.string().trim().optional(),
    aadhaarLast4,
  }),
  issues: z.array(z.string()).default([]),
  foodAllergyDetails: z.string().nullable().optional(),
  medicines: z.string().nullable().optional(),
  father: z.object({
    name: z.string().trim().optional(),
    age: z.number().optional().nullable(),
    place: z.string().trim().optional(),
    occupation: z.string().trim().optional(),
    mobile: z.string().trim().optional(),
    aadhaarLast4,
  }),
  mother: z.object({
    name: z.string().trim().optional(),
    age: z.number().optional().nullable(),
    place: z.string().trim().optional(),
    occupation: z.string().trim().optional(),
    mobile: z.string().trim().optional(),
    aadhaarLast4,
  }),
  reportFileId: z.string().uuid().nullable().optional(),
  reportUrl: z.string().max(500).nullable().optional(),
  declaration: z.object({
    accepted: z.literal(true),
    name: z.string().trim().min(1),
    textVersion: z.string().trim().min(1),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    time: z.string().trim().max(20).optional(),
  }),
});

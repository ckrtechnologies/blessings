import { z } from '../shared/docs/zod.js';

export const StudentStatusEnum = z.enum(['active', 'paused', 'discharged']);
export const ParentRelationEnum = z.enum(['mother', 'father', 'guardian']);

export const StudentEntity = z.object({
  id: z.string().uuid(),
  admission_no: z.string(),
  name: z.string().min(2).max(120),
  dob: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  gender: z.enum(['boy', 'girl', 'other']),
  address: z.string().max(300).nullable(),
  parent_user_id: z.string().uuid(),
  parent_relation: ParentRelationEnum,
  hours_per_day: z.number().min(1).max(6),
  discount_paise: z.number().int().min(0),
  status: StudentStatusEnum,
  joined_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  enquiry_id: z.string().uuid().nullable(),
  created_by: z.string().uuid(),
});

export const EnrolmentEntity = z.object({
  id: z.string().uuid(),
  student_id: z.string().uuid(),
  therapy_type_id: z.string().uuid(),
  therapist_id: z.string().uuid(),
  active: z.boolean(),
});

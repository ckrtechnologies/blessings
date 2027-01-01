import { intakeSchema } from '../../shared/utils/intakeSchema.js';
import { z } from '../../shared/docs/zod.js';
import { EnrolmentEntity, ParentRelationEnum, StudentEntity, StudentStatusEnum } from '../../models/index.js';

const mobileRegex = /^[6-9]\d{9}$/;

export const studentIdParams = z.object({
  id: z.string().uuid('Invalid student ID'),
});

export const searchQuery = z.object({
  q: z.string().trim().min(2, 'Search query must be at least 2 characters').max(80),
});

export const listStudentsQuery = z.object({
  q: z.string().trim().max(80).optional(),
  status: StudentStatusEnum.optional(),
  therapistId: z.string().uuid().optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

export const studentViewQuery = z.object({
  view: z.enum(['360', 'full']).optional().default('360'),
});

export const admitStudentBody = z.object({
  fromEnquiryId: z.string().uuid().optional().nullable(),
  child: z.object({
    name: z.string().trim().min(2).max(120),
    dob: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD'),
    gender: z.enum(['boy', 'girl', 'other']),
    address: z.string().trim().max(300).optional().nullable(),
  }),
  intake: intakeSchema.optional().nullable(),
  login: z.object({
    name: z.string().trim().min(2).max(120).optional(),
    relation: ParentRelationEnum,
    mobile: z.string().trim().regex(mobileRegex, 'Enter a valid 10-digit Indian mobile number'),
    email: z.string().trim().email().optional().nullable(),
  }),
  enrolments: z
    .array(
      z.object({
        therapyTypeId: z.string().uuid(),
        therapistId: z.string().uuid(),
      })
    )
    .default([]),
  plan: z.object({
    hoursPerDay: z.number().min(0.5).max(8),
    discountPaise: z.number().int().min(0).default(0),
    joinedOn: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
  }),
});

export const updateStudentBody = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  dob: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD').optional(),
  gender: z.enum(['boy', 'girl', 'other']).optional(),
  address: z.string().trim().max(300).optional().nullable(),
  hoursPerDay: z.number().min(0.5).max(8).optional(),
  discountPaise: z.number().int().min(0).optional(),
  joinedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD').optional(),
  status: StudentStatusEnum.optional(),
  avatarUrl: z.string().max(3_000_000).optional().nullable(),
  parentRelation: ParentRelationEnum.optional(),
  parentMobile: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile').optional(),
  parentEmail: z.string().trim().email('Enter a valid email').max(160).or(z.literal('')).optional().nullable(),
  intake: z
    .object({
      child: z
        .object({
          name: z.string().trim().min(1).optional(),
          age: z.number().min(1).max(25).optional(),
          gender: z.enum(['boy', 'girl', 'other']).optional(),
          place: z.string().trim().max(200).optional().nullable(),
          weightKg: z.number().positive().optional().nullable(),
          heightCm: z.number().positive().optional().nullable(),
          diagnosis: z.string().trim().max(300).optional().nullable(),
          aadhaarLast4: z.string().regex(/^\d{4}$/).optional().nullable(),
        })
        .optional(),
      issues: z.array(z.string()).optional(),
      foodAllergyDetails: z.string().max(500).optional().nullable(),
      medicines: z.string().max(500).optional().nullable(),
      father: z.record(z.any()).optional().nullable(),
      mother: z.record(z.any()).optional().nullable(),
      reportUrl: z.string().max(500).optional().nullable(),
    })
    .optional()
    .nullable(),
});

export const replaceEnrolmentsBody = z.array(
  z.object({
    therapyTypeId: z.string().uuid(),
    therapistId: z.string().uuid(),
  })
);

export const CreateStudentADO = StudentEntity.omit({ id: true, status: true });
export const UpdateStudentADO = z.object({
  name: z.string().min(2).max(120).nullable(),
  dob: z.string().nullable().optional(),
  gender: z.enum(['boy', 'girl', 'other']).nullable().optional(),
  address: z.string().max(300).nullable(),
  hours_per_day: z.number().min(1).max(6).nullable(),
  discount_paise: z.number().int().min(0).nullable(),
  status: StudentStatusEnum.nullable(),
  avatar_url: z.string().max(500).nullable().optional(),
  parent_relation: ParentRelationEnum.nullable().optional(),
  joined_on: z.string().nullable().optional(),
});
export const CreateEnrolmentADO = EnrolmentEntity.omit({ id: true, active: true });

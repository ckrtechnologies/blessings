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
    hoursPerDay: z.number().min(1).max(6),
    discountPaise: z.number().int().min(0).default(0),
    joinedOn: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
  }),
});

export const updateStudentBody = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  address: z.string().trim().max(300).optional().nullable(),
  hoursPerDay: z.number().min(1).max(6).optional(),
  discountPaise: z.number().int().min(0).optional(),
  status: StudentStatusEnum.optional(),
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
  address: z.string().max(300).nullable(),
  hours_per_day: z.number().min(1).max(6).nullable(),
  discount_paise: z.number().int().min(0).nullable(),
  status: StudentStatusEnum.nullable(),
});
export const CreateEnrolmentADO = EnrolmentEntity.omit({ id: true, active: true });

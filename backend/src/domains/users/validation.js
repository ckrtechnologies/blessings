import { z } from '../../shared/docs/zod.js';
import { AdminAccessEnum, UserEntity, UserRoleEnum, UserStatusEnum } from '../../models/index.js';

const mobileRegex = /^[6-9]\d{9}$/;

export const listUsersQuery = z.object({
  role: UserRoleEnum.optional(),
});

export const userIdParams = z.object({
  id: z.string().uuid('Invalid user ID'),
});

export const createUserBody = z.object({
  name: z.string().trim().min(2).max(120),
  mobile: z.string().trim().regex(mobileRegex, 'Enter a valid 10-digit Indian mobile number'),
  email: z.string().trim().email().optional().nullable(),
  role: z.enum(['admin', 'front_desk', 'therapist']),
  adminAccess: AdminAccessEnum.optional().nullable(),
  speciality: z.string().trim().max(120).optional().nullable(),
  shift: z.string().trim().max(60).optional().nullable(),
  empCode: z.string().trim().max(40).optional().nullable(),
  avatarUrl: z.string().max(3_000_000).optional().nullable(),
  employmentMeta: z.record(z.any()).optional().nullable(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
});

export const updateUserBody = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  mobile: z.string().trim().regex(mobileRegex, 'Enter a valid 10-digit Indian mobile number').optional(),
  email: z.string().trim().email().optional().nullable(),
  adminAccess: AdminAccessEnum.optional().nullable(),
  status: UserStatusEnum.optional(),
  speciality: z.string().trim().max(120).optional().nullable(),
  shift: z.string().trim().max(60).optional().nullable(),
  empCode: z.string().trim().max(40).optional().nullable(),
  avatarUrl: z.string().max(3_000_000).optional().nullable(),
  employmentMeta: z.record(z.any()).optional().nullable(),
});

export const resetPasswordBody = z.object({
  newPassword: z.string().min(8, 'Password must be at least 8 characters').max(100),
});

export const CreateUserADO = UserEntity.omit({ id: true, status: true, must_change_password: true }).extend({
  avatar_url: z.string().max(500).nullable().optional(),
  employment_meta: z.record(z.any()).optional(),
});
export const UpdateUserADO = z.object({
  name: z.string().min(2).max(120).nullable(),
  mobile: z.string().regex(mobileRegex).nullable().optional(),
  email: z.string().email().nullable(),
  admin_access: AdminAccessEnum.nullable(),
  status: UserStatusEnum.nullable(),
  speciality: z.string().max(120).nullable(),
  shift: z.string().max(60).nullable(),
  emp_code: z.string().max(40).nullable().optional(),
  avatar_url: z.string().max(500).nullable().optional(),
  employment_meta: z.record(z.any()).nullable().optional(),
});

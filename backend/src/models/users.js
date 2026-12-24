import { z } from '../shared/docs/zod.js';

export const UserRoleEnum = z.enum([
  'super_admin',
  'admin',
  'front_desk',
  'therapist',
  'parent',
]);

export const AdminAccessEnum = z.enum(['full', 'fees_reports']);
export const UserStatusEnum = z.enum(['active', 'inactive']);

export const UserEntity = z.object({
  id: z.string().uuid(),
  role: UserRoleEnum,
  admin_access: AdminAccessEnum.nullable(),
  name: z.string().min(2).max(120),
  mobile: z.string().regex(/^[6-9]\d{9}$/),
  email: z.string().email().nullable(),
  password_hash: z.string(),
  must_change_password: z.boolean(),
  status: UserStatusEnum,
  speciality: z.string().nullable(),
  shift: z.string().nullable(),
  emp_code: z.string().nullable(),
});

export const GuestUserEntity = z.object({
  id: z.string().uuid(),
  code: z.string(),
  name: z.string().min(2).max(120),
  mobile: z.string().regex(/^[6-9]\d{9}$/),
});

export const RefreshTokenEntity = z.object({
  id: z.string().uuid(),
  user_id: z.string().uuid(),
  token_hash: z.string(),
  family_id: z.string().uuid(),
  expires_at: z.date(),
  user_agent: z.string().nullable(),
});

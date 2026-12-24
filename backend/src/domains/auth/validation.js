import { z } from '../../shared/docs/zod.js';
import { GuestUserEntity, RefreshTokenEntity } from '../../models/index.js';

const mobileRegex = /^[6-9]\d{9}$/;

export const loginBody = z.object({
  mobile: z.string().trim().regex(mobileRegex, 'Enter a valid 10-digit Indian mobile number'),
  password: z.string().min(1, 'Password is required'),
});

export const guestSignupBody = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  mobile: z.string().trim().regex(mobileRegex, 'Enter a valid 10-digit Indian mobile number'),
});

export const refreshBody = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

export const changePasswordBody = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(100),
});

export const UpsertGuestADO = GuestUserEntity.pick({ name: true, mobile: true });
export const InsertSessionADO = RefreshTokenEntity.omit({ id: true });

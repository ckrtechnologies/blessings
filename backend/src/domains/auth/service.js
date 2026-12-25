import fs from 'node:fs/promises';
import path from 'node:path';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { authConfig, storageConfig } from '../../config/secrets.js';
import { BadRequest, Forbidden, NotFound, Unauthorized } from '../../shared/errors/index.js';
import { randomUuid, sha256 } from '../../shared/utils/crypto.js';
import { authRepository } from './repository.js';
import { InsertSessionADO, UpsertGuestADO } from './validation.js';

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;
const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function issueTokens(user) {
  const payload = {
    sub: user.id,
    role: user.role,
    adminAccess: user.admin_access || null,
    mobile: user.mobile,
    name: user.name,
  };

  const accessToken = jwt.sign(payload, authConfig.jwtSecret, {
    expiresIn: authConfig.accessExpiresIn,
  });

  const refreshToken = jwt.sign({ sub: user.id, role: user.role, type: 'refresh' }, authConfig.jwtRefreshSecret, {
    expiresIn: authConfig.refreshExpiresIn,
  });

  return { accessToken, refreshToken };
}

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    mobile: user.mobile,
    email: user.email || null,
    role: user.role,
    adminAccess: user.admin_access || null,
    speciality: user.speciality || null,
    shift: user.shift || null,
    empCode: user.emp_code || null,
    avatarUrl: user.avatar_url || null,
  };
}

export function createAuthService(repo = authRepository) {
  return {
    async login({ mobile, password, deviceInfo }) {
      const user = await repo.findUserByMobile(mobile);
      if (!user) {
        throw new Unauthorized('INVALID_CREDENTIALS', 'Invalid mobile number or password');
      }
      if (user.status !== 'active') {
        throw new Forbidden('ACCOUNT_INACTIVE', 'Your account is deactivated. Contact the centre admin.');
      }
      if (user.locked_until && new Date(user.locked_until) > new Date()) {
        throw new Forbidden('ACCOUNT_LOCKED', 'Account temporarily locked due to failed logins. Try again later.');
      }

      const valid = user.password_hash ? await bcrypt.compare(password, user.password_hash) : false;
      if (!valid) {
        const attempts = (user.failed_logins || 0) + 1;
        const lockedUntil = attempts >= MAX_FAILED_ATTEMPTS ? new Date(Date.now() + LOCK_DURATION_MS) : null;
        await repo.recordFailedLogin(user.id, attempts, lockedUntil);
        throw new Unauthorized('INVALID_CREDENTIALS', 'Invalid mobile number or password');
      }

      await repo.resetLoginAttempts(user.id);
      const { accessToken, refreshToken } = issueTokens(user);
      const sessionADO = InsertSessionADO.parse({
        user_id: user.id,
        token_hash: sha256(refreshToken),
        family_id: randomUuid(),
        expires_at: new Date(Date.now() + REFRESH_TTL_MS),
        user_agent: deviceInfo || null,
      });
      await repo.createSession(sessionADO);

      return { accessToken, refreshToken, user: sanitizeUser(user) };
    },

    async guestSignup({ name, mobile }) {
      const guestADO = UpsertGuestADO.parse({ name, mobile });
      const guest = await repo.upsertGuestUser(guestADO);
      const guestUser = {
        id: guest.id,
        name: guest.name,
        mobile: guest.mobile,
        role: 'guest',
        admin_access: null,
      };
      const { accessToken, refreshToken } = issueTokens(guestUser);
      return { accessToken, refreshToken, user: sanitizeUser(guestUser) };
    },

    async refresh({ refreshToken, deviceInfo }) {
      let decoded;
      try {
        decoded = jwt.verify(refreshToken, authConfig.jwtRefreshSecret);
      } catch {
        throw new Unauthorized('REFRESH_EXPIRED', 'Invalid or expired refresh token');
      }

      if (decoded.role === 'guest') {
        throw new Unauthorized('REFRESH_EXPIRED', 'Guest sessions cannot be refreshed');
      }

      const session = await repo.findActiveSession(decoded.sub, sha256(refreshToken));
      if (!session) {
        throw new Unauthorized('REFRESH_EXPIRED', 'Session expired or revoked');
      }

      const user = await repo.findUserById(decoded.sub);
      if (!user || user.status !== 'active') {
        throw new Unauthorized('ACCOUNT_INACTIVE', 'Account unavailable');
      }

      await repo.revokeSession(session.id);
      const tokens = issueTokens(user);
      const sessionADO = InsertSessionADO.parse({
        user_id: user.id,
        token_hash: sha256(tokens.refreshToken),
        family_id: session.family_id,
        expires_at: new Date(Date.now() + REFRESH_TTL_MS),
        user_agent: deviceInfo || null,
      });
      await repo.createSession(sessionADO);

      return {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        user: sanitizeUser(user),
      };
    },

    async logout({ userId, refreshToken }) {
      if (refreshToken && userId) {
        await repo.revokeSessionByHash(userId, sha256(refreshToken));
      }
      return { loggedOut: true };
    },

    async changePassword({ userId, currentPassword, newPassword }) {
      const user = await repo.findUserById(userId);
      if (!user) {
        throw new NotFound('NOT_FOUND', 'User not found');
      }
      const valid = user.password_hash ? await bcrypt.compare(currentPassword, user.password_hash) : false;
      if (!valid) {
        throw new BadRequest('INVALID_PASSWORD', 'Current password is incorrect');
      }
      const hash = await bcrypt.hash(newPassword, 10);
      await repo.updatePasswordHash(userId, hash);
      return { updated: true };
    },

    async getProfile(userId) {
      const user = await repo.findUserById(userId);
      if (!user) {
        throw new NotFound('NOT_FOUND', 'User not found');
      }
      return { user: sanitizeUser(user) };
    },

    async updateProfile({ userId, name, email, avatarUrl }) {
      const user = await repo.updateProfile(userId, { name, email, avatarUrl });
      if (!user) {
        throw new NotFound('NOT_FOUND', 'User not found');
      }
      return { user: sanitizeUser(user) };
    },

    async uploadAvatar({ userId, dataUrl }) {
      const match = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
      if (!match) {
        throw new BadRequest('INVALID_IMAGE', 'Only PNG, JPEG, or WEBP base64 images are supported');
      }
      const mime = match[1];
      const buf = Buffer.from(match[2], 'base64');
      if (buf.length > 2 * 1024 * 1024) {
        throw new BadRequest('IMAGE_TOO_LARGE', 'Avatar image must be 2 MB or smaller');
      }
      const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
      const avatarsDir = path.resolve(process.cwd(), storageConfig.publicDir, 'avatars');
      await fs.mkdir(avatarsDir, { recursive: true });
      const filename = `${userId}-${Date.now()}.${ext}`;
      await fs.writeFile(path.join(avatarsDir, filename), buf);
      const avatarUrl = `/cdn/avatars/${filename}`;
      const user = await repo.updateProfile(userId, { avatarUrl });
      if (!user) {
        throw new NotFound('NOT_FOUND', 'User not found');
      }
      return { avatarUrl, user: sanitizeUser(user) };
    },
  };
}

export const authService = createAuthService();

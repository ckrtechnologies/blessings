import fs from 'node:fs/promises';
import path from 'node:path';
import bcrypt from 'bcrypt';
import { storageConfig } from '../../config/secrets.js';
import { BadRequest, Conflict, NotFound, Unprocessable } from '../../shared/errors/index.js';
import { usersRepository } from './repository.js';
import { CreateUserADO, UpdateUserADO } from './validation.js';

async function persistAvatarIfDataUrl(avatarUrl, keyHint = 'staff') {
  if (!avatarUrl) return null;
  if (!String(avatarUrl).startsWith('data:')) return avatarUrl;
  const match = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(avatarUrl);
  if (!match) {
    throw new BadRequest('INVALID_IMAGE', 'Only PNG, JPEG, or WEBP avatar images are supported');
  }
  const buf = Buffer.from(match[2], 'base64');
  if (buf.length > 2 * 1024 * 1024) {
    throw new BadRequest('IMAGE_TOO_LARGE', 'Avatar image must be 2 MB or smaller');
  }
  const ext = match[1] === 'image/png' ? 'png' : match[1] === 'image/webp' ? 'webp' : 'jpg';
  const avatarsDir = path.resolve(process.cwd(), storageConfig.publicDir, 'avatars');
  await fs.mkdir(avatarsDir, { recursive: true });
  const filename = `${String(keyHint).replace(/[^a-zA-Z0-9_-]/g, '')}-${Date.now()}.${ext}`;
  await fs.writeFile(path.join(avatarsDir, filename), buf);
  return `/cdn/avatars/${filename}`;
}

export function createUsersService(repo = usersRepository) {
  return {
    async listUsers({ role }) {
      return repo.listUsers({ role });
    },

    async createUser({ name, mobile, email, role, adminAccess, speciality, shift, empCode, avatarUrl, employmentMeta, password }) {
      if (role === 'admin' && !adminAccess) {
        throw new Unprocessable('VALIDATION_ERROR', 'Validation failed', {
          adminAccess: 'adminAccess is required for admin role',
        });
      }
      const passwordHash = await bcrypt.hash(password, 10);
      const savedAvatarUrl = await persistAvatarIfDataUrl(avatarUrl, mobile || 'teacher');
      const ado = CreateUserADO.parse({
        name,
        mobile,
        email: email ?? null,
        role,
        admin_access: adminAccess ?? null,
        speciality: speciality ?? null,
        shift: shift ?? null,
        emp_code: empCode ?? null,
        avatar_url: savedAvatarUrl,
        employment_meta: employmentMeta ?? {},
        password_hash: passwordHash,
      });
      return repo.createUser(ado);
    },

    async updateUser(id, updates) {
      const savedAvatarUrl =
        updates.avatarUrl !== undefined ? await persistAvatarIfDataUrl(updates.avatarUrl, id) : undefined;
      const ado = UpdateUserADO.parse({
        name: updates.name ?? null,
        mobile: updates.mobile ?? null,
        email: updates.email ?? null,
        admin_access: updates.adminAccess ?? null,
        status: updates.status ?? null,
        speciality: updates.speciality ?? null,
        shift: updates.shift ?? null,
        emp_code: updates.empCode ?? null,
        avatar_url: savedAvatarUrl !== undefined ? savedAvatarUrl : null,
        employment_meta: updates.employmentMeta ?? null,
      });
      try {
        const updated = await repo.updateUser(id, ado);
        if (!updated) {
          throw new NotFound('NOT_FOUND', 'User not found');
        }
        return updated;
      } catch (err) {
        if (err?.code === '23505') {
          throw new Conflict('DUPLICATE_MOBILE', 'A user with this mobile number already exists');
        }
        throw err;
      }
    },

    async resetPassword(id, newPassword) {
      const passwordHash = await bcrypt.hash(newPassword, 10);
      const updated = await repo.updatePasswordHash(id, passwordHash);
      if (!updated) {
        throw new NotFound('NOT_FOUND', 'User not found');
      }
      return { reset: true };
    },

    async listGuestUsers() {
      return repo.listGuestUsers();
    },
  };
}

export const usersService = createUsersService();

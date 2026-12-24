import bcrypt from 'bcrypt';
import { NotFound, Unprocessable } from '../../shared/errors/index.js';
import { usersRepository } from './repository.js';
import { CreateUserADO, UpdateUserADO } from './validation.js';

export function createUsersService(repo = usersRepository) {
  return {
    async listUsers({ role }) {
      return repo.listUsers({ role });
    },

    async createUser({ name, mobile, email, role, adminAccess, speciality, shift, empCode, password }) {
      if (role === 'admin' && !adminAccess) {
        throw new Unprocessable('VALIDATION_ERROR', 'Validation failed', {
          adminAccess: 'adminAccess is required for admin role',
        });
      }
      const passwordHash = await bcrypt.hash(password, 10);
      const ado = CreateUserADO.parse({
        name,
        mobile,
        email: email ?? null,
        role,
        admin_access: adminAccess ?? null,
        speciality: speciality ?? null,
        shift: shift ?? null,
        emp_code: empCode ?? null,
        password_hash: passwordHash,
      });
      return repo.createUser(ado);
    },

    async updateUser(id, updates) {
      const ado = UpdateUserADO.parse({
        name: updates.name ?? null,
        email: updates.email ?? null,
        admin_access: updates.adminAccess ?? null,
        status: updates.status ?? null,
        speciality: updates.speciality ?? null,
        shift: updates.shift ?? null,
      });
      const updated = await repo.updateUser(id, ado);
      if (!updated) {
        throw new NotFound('NOT_FOUND', 'User not found');
      }
      return updated;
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

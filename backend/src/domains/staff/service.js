import { Conflict, NotFound, Unprocessable } from '../../shared/errors/index.js';
import { todayIST } from '../../shared/utils/dates.js';
import { staffRepository } from './repository.js';
import { CreateLeaveRequestADO } from './validation.js';

function currentTimeIST(now = new Date()) {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(now);
}

function diffDays(fromStr, toStr) {
  const a = new Date(`${fromStr}T12:00:00Z`);
  const b = new Date(`${toStr}T12:00:00Z`);
  return Math.floor((b - a) / (24 * 60 * 60 * 1000));
}

export function createStaffService(repo = staffRepository, { lateAfter = '09:45' } = {}) {
  return {
    async checkIn(userId, now = new Date()) {
      const day = todayIST(now);
      const existing = await repo.findPunchForDay(userId, day);
      if (existing && existing.checkInAt) {
        throw new Conflict('ALREADY_CHECKED_IN', 'You have already checked in today');
      }

      const late = currentTimeIST(now) > lateAfter;
      return repo.insertCheckIn({
        userId,
        day,
        checkInAt: now.toISOString(),
        late,
      });
    },

    async checkOut(userId, now = new Date()) {
      const day = todayIST(now);
      const existing = await repo.findPunchForDay(userId, day);
      if (!existing || !existing.checkInAt) {
        throw new Conflict('NOT_CHECKED_IN', 'You have not checked in today');
      }
      if (existing.checkOutAt) {
        throw new Conflict('ALREADY_CHECKED_OUT', 'You have already checked out today');
      }
      return repo.setCheckOut(existing.id, now.toISOString());
    },

    async getMyAttendance(userId, month) {
      const monthPrefix = month || todayIST().slice(0, 7);
      const entries = await repo.listMyAttendance(userId, monthPrefix);
      return { month: monthPrefix, entries };
    },

    async getStaffBoard(date) {
      const day = date || todayIST();
      const rows = await repo.getStaffBoard(day);
      return {
        date: day,
        staff: rows.map((r) => ({
          ...r,
          status: r.checkInAt ? (r.late ? 'late' : 'present') : 'absent',
        })),
      };
    },

    async getLeavePolicy() {
      const types = await repo.listLeaveTypes();
      return { lateAfter, types };
    },

    async updateLeavePolicy(input) {
      const types = await repo.upsertLeaveTypes(input.types);
      return { lateAfter: input.lateAfter || lateAfter, types };
    },

    async getMyLeave(userId) {
      const [types, requests] = await Promise.all([
        repo.listLeaveTypes(),
        repo.listUserLeaveRequests(userId),
      ]);

      const balances = types
        .filter((t) => t.active)
        .map((t) => {
          const used = requests
            .filter((r) => r.leaveTypeId === t.id && r.status === 'approved')
            .reduce((sum, r) => sum + Number(r.days || 0), 0);
          const allowed = Number(t.daysPerYear || 0);
          return {
            typeId: t.id,
            name: t.name,
            allowed,
            used,
            left: Math.max(0, allowed - used),
          };
        });

      return { balances, requests };
    },

    async applyLeave({ userId, input }) {
      const types = await repo.listLeaveTypes();
      const leaveType = types.find((t) => t.id === input.leaveTypeId && t.active);
      if (!leaveType) {
        throw new NotFound('NOT_FOUND', 'Leave category not found');
      }

      if (input.toDate < input.fromDate) {
        throw new Unprocessable('VALIDATION_ERROR', 'toDate must be >= fromDate');
      }

      const days = input.halfDay ? 0.5 : diffDays(input.fromDate, input.toDate) + 1;
      const noticeDays = diffDays(todayIST(), input.fromDate);
      if (noticeDays < Number(leaveType.noticeDays || 0)) {
        throw new Unprocessable(
          'NOTICE_RULE',
          `${leaveType.name} requires at least ${leaveType.noticeDays} day(s) advance notice`
        );
      }

      const existing = await repo.listUserLeaveRequests(userId);
      const used = existing
        .filter((r) => r.leaveTypeId === leaveType.id && r.status === 'approved')
        .reduce((sum, r) => sum + Number(r.days || 0), 0);
      const left = Number(leaveType.daysPerYear || 0) - used;

      if (days > left) {
        throw new Unprocessable(
          'INSUFFICIENT_BALANCE',
          `Only ${Math.max(0, left)} day(s) left for ${leaveType.name}`
        );
      }

      const ado = CreateLeaveRequestADO.parse({
        user_id: userId,
        leave_type_id: leaveType.id,
        from_date: input.fromDate,
        to_date: input.toDate,
        days,
        reason: input.reason,
        status: 'pending',
      });

      return repo.insertLeaveRequest(ado);
    },

    async listAllLeaveRequests(status) {
      return repo.listAllLeaveRequests(status);
    },

    async decideLeave({ id, input, user }) {
      const reqRow = await repo.findLeaveById(id);
      if (!reqRow) {
        throw new NotFound('NOT_FOUND', 'Leave request not found');
      }
      if (reqRow.status !== 'pending') {
        throw new Conflict('ALREADY_DECIDED', `Leave request is already ${reqRow.status}`);
      }
      return repo.decideLeaveRequest(id, {
        status: input.decision,
        decisionNote: input.note,
        decidedBy: user.id,
      });
    },
  };
}

export const staffService = createStaffService();

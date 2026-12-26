import { HEALTH_ALERTS } from '../../shared/utils/enums.js';
import { Conflict, Forbidden, NotFound } from '../../shared/errors/index.js';
import { todayIST } from '../../shared/utils/dates.js';
import { attendanceRepository } from './repository.js';
import { CreateSessionAttendanceADO } from './validation.js';

function getIsoWeekdayIST(dateStr) {
  const d = new Date(`${dateStr}T12:00:00Z`);
  const day = d.getUTCDay();
  return day === 0 ? 7 : day;
}

function extractAlerts(issues = []) {
  return (issues || []).filter((item) => HEALTH_ALERTS.includes(item));
}

export function createAttendanceService(repo = attendanceRepository) {
  return {
    async getTherapistToday(therapistId) {
      const today = todayIST();
      const weekday = getIsoWeekdayIST(today);
      const [punch, rawSessions] = await Promise.all([
        repo.getStaffPunchForDay(therapistId, today),
        repo.getTherapistSessionsForDay(therapistId, today, weekday),
      ]);

      return {
        date: today,
        checkIn: punch?.checkInAt ? { at: punch.checkInAt, late: Boolean(punch.late) } : null,
        checkOut: punch?.checkOutAt ? { at: punch.checkOutAt } : null,
        sessions: rawSessions.map((s) => ({
          slotId: s.slotId,
          start: String(s.startAt).slice(0, 5),
          end: String(s.endAt).slice(0, 5),
          child: {
            id: s.studentId,
            name: s.studentName,
            admissionNo: s.admissionNo,
            avatarUrl: s.avatarUrl || null,
          },
          therapy: s.therapyName,
          room: s.room,
          alerts: extractAlerts(s.issues),
          attendanceId: s.attendanceId || null,
          mark: s.mark || null,
          hours: s.hours !== null && s.hours !== undefined ? Number(s.hours) : null,
        })),
      };
    },

    async getTherapistStudents(therapistId) {
      const rows = await repo.getTherapistStudents(therapistId);
      return rows.map((r) => ({
        ...r,
        alerts: extractAlerts(r.issues),
      }));
    },

    async getTherapistStudentDetail({ therapistId, studentId, ip }) {
      const student = await repo.getTherapistStudentDetail(therapistId, studentId);
      if (!student) {
        throw new NotFound('NOT_FOUND', 'Student not assigned to you');
      }

      await repo.writeAuditLog({
        actorId: therapistId,
        action: 'health.read',
        entity: 'student',
        entityId: studentId,
        ip,
      });

      return {
        ...student,
        alerts: extractAlerts(student.issues),
      };
    },

    async markSession({ input, user }) {
      const slot = await repo.findSlotForAttendance(input.slotId);
      if (!slot) {
        throw new NotFound('NOT_FOUND', 'Timetable slot not found');
      }

      if (user.role === 'therapist') {
        if (slot.therapistId !== user.id) {
          throw new Forbidden('FORBIDDEN', 'You can only mark your own sessions');
        }
        if (input.sessionDate !== todayIST()) {
          throw new Conflict('NOT_TODAY', 'Therapists can only mark attendance for today');
        }
      }

      const normalizedHours = input.mark === 'attended' ? input.hours : 0;
      const ado = CreateSessionAttendanceADO.parse({
        slot_id: slot.id,
        session_date: input.sessionDate,
        student_id: slot.studentId,
        therapist_id: slot.therapistId,
        mark: input.mark,
        hours: normalizedHours,
        marked_by: user.id,
      });

      return repo.insertAttendance(ado);
    },

    async updateSession({ id, input, user, ip }) {
      const existing = await repo.findAttendanceById(id);
      if (!existing) {
        throw new NotFound('NOT_FOUND', 'Attendance record not found');
      }

      const sessionDate = String(existing.sessionDate).slice(0, 10);
      if (user.role === 'therapist') {
        if (existing.therapistId !== user.id) {
          throw new Forbidden('FORBIDDEN', 'You can only edit your own attendance');
        }
        if (sessionDate !== todayIST()) {
          throw new Conflict('NOT_TODAY', 'Therapists can only edit today’s attendance');
        }
      }

      const normalizedHours = input.mark === 'attended' ? input.hours : 0;
      const updated = await repo.updateAttendance(id, {
        mark: input.mark,
        hours: normalizedHours,
        markedBy: user.id,
      });

      if (user.role === 'super_admin') {
        await repo.writeAuditLog({
          actorId: user.id,
          action: 'attendance.override',
          entity: 'session_attendance',
          entityId: id,
          meta: { mark: input.mark, hours: normalizedHours },
          ip,
        });
      }

      return updated;
    },

    async getTherapistMonthLog(therapistId, month) {
      const monthPrefix = month || todayIST().slice(0, 7);
      const entries = await repo.getTherapistMonthLog(therapistId, monthPrefix);
      const totalHours = entries.reduce((sum, e) => sum + (e.mark === 'attended' ? Number(e.hours || 0) : 0), 0);
      return { month: monthPrefix, totalHours, entries };
    },

    async getAttendanceReport(month) {
      const monthPrefix = month || todayIST().slice(0, 7);
      const rows = await repo.getAttendanceReport(monthPrefix);
      return { month: monthPrefix, rows };
    },

    async getStudentAttendance(studentId) {
      return repo.getStudentAttendance(studentId);
    },

    async listAllAttendance(filters) {
      return repo.listAllAttendance(filters);
    },
  };
}

export const attendanceService = createAttendanceService();

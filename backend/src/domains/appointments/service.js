import { BadRequest, Conflict, Forbidden, NotFound } from '../../shared/errors/index.js';
import { canTransitionAppointment, FD_ALLOWED_STATUSES, SA_ALLOWED_STATUSES } from './policies.js';
import { appointmentsRepository } from './repository.js';
import { CreateAppointmentADO } from './validation.js';

function getIsoWeekdayIST(dateStr) {
  const d = new Date(`${dateStr}T12:00:00Z`);
  const day = d.getUTCDay();
  return day === 0 ? 7 : day;
}

export function createAppointmentsService(repo = appointmentsRepository) {
  return {
    async getOwnerSlots({ date, kind }) {
      const blocked = await repo.isDateBlockedOrHoliday(date);
      if (blocked) {
        return { date, kind, slots: [] };
      }

      const weekday = getIsoWeekdayIST(date);
      const configuredTimes = await repo.getAvailabilityForDay(kind, weekday);
      if (configuredTimes.length === 0) {
        return { date, kind, slots: [] };
      }

      const bookedIsoSet = new Set(await repo.getBookedStartsForDate(date));
      const slots = configuredTimes.map((hhmm) => {
        const startsAt = new Date(`${date}T${hhmm}:00+05:30`).toISOString();
        return {
          startsAt,
          time: hhmm,
          free: !bookedIsoSet.has(startsAt),
        };
      });

      return { date, kind, slots };
    },

    async bookAppointmentInTx(tx, { kind, enquiryId = null, studentId = null, startsAt, minutes = 30, note, bookedBy }) {
      const conflict = await repo.findSlotConflict(startsAt, tx);
      if (conflict) {
        throw new Conflict('SLOT_TAKEN', 'This slot was just taken');
      }

      const ado = CreateAppointmentADO.parse({
        kind,
        enquiry_id: enquiryId,
        student_id: studentId,
        starts_at: new Date(startsAt).toISOString(),
        minutes: Number(minutes) || 30,
        status: 'booked',
        note: note ?? null,
        booked_by: bookedBy ?? null,
      });

      try {
        return await repo.insertAppointment(tx, ado);
      } catch (err) {
        if (err?.code === '23505') {
          throw new Conflict('SLOT_TAKEN', 'This slot was just taken');
        }
        throw err;
      }
    },

    async bookEnquiryAppointment({ enquiryId, startsAt, minutes, note, user }) {
      return this.bookAppointmentInTx(null, {
        kind: 'opd',
        enquiryId,
        startsAt,
        minutes,
        note,
        bookedBy: user.role === 'guest' ? null : user.id,
      });
    },

    async bookPtmAppointment({ studentId, startsAt, minutes, note, user }) {
      return this.bookAppointmentInTx(null, {
        kind: 'ptm',
        studentId,
        startsAt,
        minutes,
        note,
        bookedBy: user.id,
      });
    },

    async listAppointments(queryParams) {
      return repo.listAppointments(queryParams);
    },

    async patchAppointment({ id, input, user }) {
      const existing = await repo.findById(id);
      if (!existing) {
        throw new NotFound('NOT_FOUND', 'Appointment not found');
      }

      if (input.action === 'reschedule') {
        if (!input.startsAt) {
          throw new BadRequest('BAD_REQUEST', 'startsAt is required to reschedule');
        }
        const conflict = await repo.findSlotConflict(input.startsAt);
        if (conflict && conflict.id !== id) {
          throw new Conflict('SLOT_TAKEN', 'This slot was just taken');
        }
        return repo.reschedule(id, new Date(input.startsAt).toISOString(), input.note);
      }

      if (!input.status) {
        throw new BadRequest('BAD_REQUEST', 'Provide action=reschedule or status');
      }

      const allowedForRole = user.role === 'super_admin' ? SA_ALLOWED_STATUSES : FD_ALLOWED_STATUSES;
      if (!allowedForRole.includes(input.status)) {
        throw new Forbidden('FORBIDDEN', `Role ${user.role} cannot set status ${input.status}`);
      }

      if (!canTransitionAppointment(existing.status, input.status)) {
        throw new Conflict(
          'INVALID_TRANSITION',
          `Cannot transition appointment from ${existing.status} to ${input.status}`
        );
      }

      return repo.updateStatus(id, input.status, user.id, input.note);
    },

    async deleteAppointment(id) {
      const existing = await repo.findById(id);
      if (!existing) {
        throw new NotFound('NOT_FOUND', 'Appointment not found');
      }
      await repo.deleteById(id);
      return { deleted: true, id };
    },
  };
}

export const appointmentsService = createAppointmentsService();

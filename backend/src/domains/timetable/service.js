import { withTx } from '../../shared/db/withTx.js';
import { BadRequest, Conflict, NotFound } from '../../shared/errors/index.js';
import { todayIST } from '../../shared/utils/dates.js';
import { timetableRepository } from './repository.js';
import { CreateTimetableSlotADO } from './validation.js';

function addHoursToHHMM(startAt, hours) {
  const [hh, mm] = startAt.split(':').map(Number);
  const totalMins = hh * 60 + mm + Math.round(hours * 60);
  const endH = String(Math.floor(totalMins / 60)).padStart(2, '0');
  const endM = String(totalMins % 60).padStart(2, '0');
  return `${endH}:${endM}`;
}

function dayBefore(dateStr) {
  const d = new Date(`${dateStr}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

export function createTimetableService(repo = timetableRepository, { runInTx = withTx } = {}) {
  return {
    async listSlots(queryParams) {
      const onDate = queryParams.on || todayIST();
      return repo.listSlots({
        onDate,
        weekday: queryParams.weekday,
        studentId: queryParams.studentId,
        therapistId: queryParams.therapistId,
      });
    },

    async createSlots({ input, user }) {
      const endAt = addHoursToHHMM(input.startAt, input.hours);
      if (endAt > '18:00' || input.startAt < '09:00') {
        throw new BadRequest('OUTSIDE_HOURS', 'Sessions must fall between 09:00 and 18:00');
      }

      return runInTx(async (tx) => {
        const enrolment = await repo.findEnrolment(input.enrolmentId, tx);
        if (!enrolment || enrolment.studentId !== input.studentId) {
          throw new NotFound('NOT_FOUND', 'Active enrolment not found for this student');
        }

        const clashes = [];
        for (const weekday of input.weekdays) {
          const found = await repo.findClashes(tx, {
            studentId: input.studentId,
            therapistId: enrolment.therapistId,
            weekday,
            startAt: input.startAt,
            endAt,
            validFrom: input.validFrom,
          });
          for (const c of found) {
            clashes.push({
              weekday,
              therapist: c.therapistName,
              child: c.studentName,
              start: String(c.startAt).slice(0, 5),
              end: String(c.endAt).slice(0, 5),
            });
          }
        }

        if (clashes.length > 0) {
          throw new Conflict('SLOT_CLASH', 'Timetable slot clashes with an existing session', {
            clashes,
          });
        }

        const created = [];
        for (const weekday of input.weekdays) {
          const ado = CreateTimetableSlotADO.parse({
            student_id: input.studentId,
            enrolment_id: input.enrolmentId,
            therapist_id: enrolment.therapistId,
            weekday,
            start_at: input.startAt,
            end_at: endAt,
            room: input.room ?? null,
            valid_from: input.validFrom,
            valid_to: null,
            created_by: user.id,
          });
          try {
            created.push(await repo.insertSlot(tx, ado));
          } catch (err) {
            if (err?.code === '23P01') {
              throw new Conflict('SLOT_CLASH', 'Timetable slot clashes with an existing session');
            }
            throw err;
          }
        }

        return created;
      });
    },

    async patchSlot({ id, input, user }) {
      return runInTx(async (tx) => {
        const existing = await repo.findSlotById(id, tx);
        if (!existing) {
          throw new NotFound('NOT_FOUND', 'Timetable slot not found');
        }

        await repo.endSlot(tx, id, dayBefore(input.fromDate));

        if (input.cancel) {
          return { cancelled: true, id, validTo: dayBefore(input.fromDate) };
        }

        const startAt = input.startAt || String(existing.startAt).slice(0, 5);
        const existingMins =
          Number(String(existing.endAt).slice(0, 2)) * 60 +
          Number(String(existing.endAt).slice(3, 5)) -
          (Number(String(existing.startAt).slice(0, 2)) * 60 + Number(String(existing.startAt).slice(3, 5)));
        const hours = input.hours ?? existingMins / 60;
        const endAt = addHoursToHHMM(startAt, hours);
        const therapistId = input.therapistId || existing.therapistId;

        const clashes = await repo.findClashes(tx, {
          studentId: existing.studentId,
          therapistId,
          weekday: existing.weekday,
          startAt,
          endAt,
          validFrom: input.fromDate,
          excludeId: id,
        });
        if (clashes.length > 0) {
          throw new Conflict('SLOT_CLASH', 'Timetable slot clashes with an existing session', {
            clashes,
          });
        }

        const ado = CreateTimetableSlotADO.parse({
          student_id: existing.studentId,
          enrolment_id: existing.enrolmentId,
          therapist_id: therapistId,
          weekday: existing.weekday,
          start_at: startAt,
          end_at: endAt,
          room: input.room !== undefined ? input.room : existing.room,
          valid_from: input.fromDate,
          valid_to: null,
          created_by: user.id,
        });

        try {
          return await repo.insertSlot(tx, ado);
        } catch (err) {
          if (err?.code === '23P01') {
            throw new Conflict('SLOT_CLASH', 'Timetable slot clashes with an existing session');
          }
          throw err;
        }
      });
    },
  };
}

export const timetableService = createTimetableService();

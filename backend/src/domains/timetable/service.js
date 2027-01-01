import { withTx } from '../../shared/db/withTx.js';
import { BadRequest, Conflict, NotFound } from '../../shared/errors/index.js';
import { todayIST } from '../../shared/utils/dates.js';
import { timetableRepository } from './repository.js';
import { studentsRepository } from '../students/repository.js';
import { CreateTimetableSlotADO } from './validation.js';

const WEEKDAY_NAMES = ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function to12h(hhmm = '') {
  const [h, m] = String(hhmm).slice(0, 5).split(':').map(Number);
  if (Number.isNaN(h)) return hhmm;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:${String(m || 0).padStart(2, '0')} ${suffix}`;
}

function formatClashMessage(c) {
  if (!c) return 'This slot overlaps with an existing session. Please choose a different time or teacher.';
  const day = WEEKDAY_NAMES[c.weekday] || 'that day';
  return `Cannot schedule: ${c.therapist} already has ${c.child} from ${to12h(c.start)} to ${to12h(c.end)} on ${day}. Please pick a different time or teacher.`;
}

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

function hasWeekdayInRange(weekday, fromIso, toIso) {
  if (!fromIso || !toIso || toIso < fromIso) return false;
  const cur = new Date(`${fromIso}T12:00:00Z`);
  const end = new Date(`${toIso}T12:00:00Z`);
  let guard = 0;
  while (cur <= end && guard < 14) {
    guard += 1;
    const wd = cur.getUTCDay() === 0 ? 7 : cur.getUTCDay();
    if (wd === weekday) return true;
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return false;
}

export function createTimetableService(repo = timetableRepository, { runInTx = withTx, studentsRepo = studentsRepository } = {}) {
  return {
    async listSlots(queryParams) {
      const onDate = queryParams.on || todayIST();
      return repo.listSlots({
        onDate,
        from: queryParams.from,
        to: queryParams.to,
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
      if (input.validTo && input.validTo < input.validFrom) {
        throw new BadRequest('INVALID_RANGE', 'End date must be on or after start date');
      }
      if (input.validTo && input.validTo === input.validFrom) {
        const invalidDay = input.weekdays.find((wd) => !hasWeekdayInRange(wd, input.validFrom, input.validTo));
        if (invalidDay) {
          throw new BadRequest('INVALID_DAY', 'Selected date is a Sunday or does not match the chosen weekday');
        }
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
            validTo: input.validTo ?? null,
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
          throw new Conflict('SLOT_CLASH', formatClashMessage(clashes[0]), {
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
            note: input.note ?? null,
            valid_from: input.validFrom,
            valid_to: input.validTo ?? null,
            created_by: user.id,
          });
          try {
            created.push(await repo.insertSlot(tx, ado));
          } catch (err) {
            if (err?.code === '23P01') {
              throw new Conflict(
                'SLOT_CLASH',
                'Cannot schedule: This teacher or student already has an overlapping session at that time. Please pick a different time.'
              );
            }
            throw err;
          }
        }

        if (runInTx === withTx && studentsRepo?.ensureFeesForBookedRange) {
          await studentsRepo.ensureFeesForBookedRange(tx, {
            studentId: input.studentId,
            validFrom: input.validFrom,
            validTo: input.validTo ?? null,
          });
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

        const existingValidFrom =
          existing.validFrom instanceof Date
            ? existing.validFrom.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
            : String(existing.validFrom).slice(0, 10);
        const existingValidTo = existing.validTo
          ? existing.validTo instanceof Date
            ? existing.validTo.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
            : String(existing.validTo).slice(0, 10)
          : null;
        const nextValidTo =
          existingValidTo && existingValidTo === existingValidFrom ? input.fromDate : existingValidTo;

        const prevDay = dayBefore(input.fromDate);
        if (existingValidFrom >= input.fromDate || !hasWeekdayInRange(existing.weekday, existingValidFrom, prevDay)) {
          await repo.deleteSlot(tx, id);
          if (input.cancel) {
            return { cancelled: true, id, validTo: existingValidFrom };
          }
        } else {
          await repo.endSlot(tx, id, prevDay);
          if (input.cancel) {
            return { cancelled: true, id, validTo: prevDay };
          }
        }

        const startAt = input.startAt || String(existing.startAt).slice(0, 5);
        const existingMins =
          Number(String(existing.endAt).slice(0, 2)) * 60 +
          Number(String(existing.endAt).slice(3, 5)) -
          (Number(String(existing.startAt).slice(0, 2)) * 60 + Number(String(existing.startAt).slice(3, 5)));
        const hours = input.hours ?? existingMins / 60;
        const endAt = addHoursToHHMM(startAt, hours);
        const therapistId = input.therapistId || existing.therapistId;
        const weekday = input.weekday || existing.weekday;

        const clashes = await repo.findClashes(tx, {
          studentId: existing.studentId,
          therapistId,
          weekday,
          startAt,
          endAt,
          validFrom: input.fromDate,
          validTo: nextValidTo,
          excludeId: id,
        });
        if (clashes.length > 0) {
          const first = clashes[0];
          throw new Conflict(
            'SLOT_CLASH',
            formatClashMessage({
              weekday: first.weekday,
              therapist: first.therapistName,
              child: first.studentName,
              start: String(first.startAt).slice(0, 5),
              end: String(first.endAt).slice(0, 5),
            }),
            { clashes }
          );
        }

        const ado = CreateTimetableSlotADO.parse({
          student_id: existing.studentId,
          enrolment_id: existing.enrolmentId,
          therapist_id: therapistId,
          weekday,
          start_at: startAt,
          end_at: endAt,
          room: input.room !== undefined ? input.room : existing.room,
          note: input.note !== undefined ? input.note : existing.note,
          valid_from: input.fromDate,
          valid_to: nextValidTo,
          created_by: user.id,
        });

        try {
          return await repo.insertSlot(tx, ado);
        } catch (err) {
          if (err?.code === '23P01') {
            throw new Conflict(
              'SLOT_CLASH',
              'Cannot schedule: This teacher or student already has an overlapping session at that time. Please pick a different time.'
            );
          }
          throw err;
        }
      });
    },
  };
}

export const timetableService = createTimetableService();

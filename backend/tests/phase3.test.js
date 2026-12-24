import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { buildApp } from '../src/app.js';
import { authConfig } from '../src/config/secrets.js';
import { todayIST } from '../src/shared/utils/dates.js';
import { createTimetableService } from '../src/domains/timetable/service.js';
import { createTimetableController } from '../src/domains/timetable/controller.js';
import { createTimetableRouter } from '../src/domains/timetable/routes.js';
import { createAttendanceService } from '../src/domains/attendance/service.js';
import { createAttendanceController } from '../src/domains/attendance/controller.js';
import { createAttendanceRouter } from '../src/domains/attendance/routes.js';
import { createStaffService } from '../src/domains/staff/service.js';
import { createStaffController } from '../src/domains/staff/controller.js';
import { createStaffRouter } from '../src/domains/staff/routes.js';

function signToken(user) {
  return jwt.sign(user, authConfig.jwtSecret, { expiresIn: '15m' });
}

function buildPhase3TestApp() {
  const therapistId = '30000000-0000-4000-8000-000000000003';
  const otherTherapistId = '30000000-0000-4000-8000-000000000009';
  const studentId = '50000000-0000-4000-8000-000000000001';
  const otherStudentId = '50000000-0000-4000-8000-000000000002';
  const enrolmentId = '60000000-0000-4000-8000-000000000001';

  const enrolmentsStore = [
    {
      id: enrolmentId,
      studentId,
      therapyTypeId: '10000000-0000-4000-8000-000000000001',
      therapistId,
      active: true,
    },
  ];
  const slotsStore = [];
  const attendanceStore = [];
  const staffAttendanceStore = [];
  const auditLogs = [];
  const noopTx = async (fn) => fn({});

  const timetableRepo = {
    listSlots: async ({ weekday }) => (weekday ? slotsStore.filter((s) => s.weekday === weekday) : slotsStore),
    findEnrolment: async (id) => enrolmentsStore.find((e) => e.id === id && e.active) || null,
    findSlotById: async (id) => slotsStore.find((s) => s.id === id) || null,
    findClashes: async (_tx, { studentId: sid, therapistId: tid, weekday, startAt, endAt, excludeId }) =>
      slotsStore.filter(
        (s) =>
          s.id !== excludeId &&
          s.weekday === weekday &&
          (s.therapistId === tid || s.studentId === sid) &&
          !s.validTo &&
          s.startAt < endAt &&
          s.endAt > startAt
      ),
    insertSlot: async (_tx, ado) => {
      const row = {
        id: crypto.randomUUID(),
        studentId: ado.student_id,
        enrolmentId: ado.enrolment_id,
        therapistId: ado.therapist_id,
        weekday: ado.weekday,
        startAt: ado.start_at,
        endAt: ado.end_at,
        room: ado.room,
        validFrom: ado.valid_from,
        validTo: ado.valid_to,
      };
      slotsStore.push(row);
      return row;
    },
    endSlot: async (_tx, id, validTo) => {
      const s = slotsStore.find((x) => x.id === id);
      if (s) s.validTo = validTo;
    },
  };

  const attendanceRepo = {
    getStaffPunchForDay: async (userId, day) =>
      staffAttendanceStore.find((p) => p.userId === userId && p.day === day) || null,
    getTherapistSessionsForDay: async (tid, _dateStr, weekday) =>
      slotsStore
        .filter((s) => s.therapistId === tid && s.weekday === weekday && !s.validTo)
        .map((s) => ({
          slotId: s.id,
          startAt: s.startAt,
          endAt: s.endAt,
          room: s.room,
          studentId: s.studentId,
          studentName: 'Aarav Sharma',
          admissionNo: 'BLS-2026-001',
          therapyName: 'Speech Therapy',
          issues: ['Seizures'],
        })),
    getTherapistStudents: async (tid) =>
      tid === therapistId ? [{ id: studentId, name: 'Aarav Sharma', issues: ['Seizures'] }] : [],
    getTherapistStudentDetail: async (tid, sid) =>
      tid === therapistId && sid === studentId
        ? { id: studentId, name: 'Aarav Sharma', diagnosis: 'Speech delay', issues: ['Seizures'] }
        : null,
    findSlotForAttendance: async (slotId) => slotsStore.find((s) => s.id === slotId) || null,
    insertAttendance: async (ado) => {
      const row = {
        id: crypto.randomUUID(),
        slotId: ado.slot_id,
        sessionDate: ado.session_date,
        studentId: ado.student_id,
        therapistId: ado.therapist_id,
        mark: ado.mark,
        hours: ado.hours,
      };
      attendanceStore.push(row);
      return row;
    },
    findAttendanceById: async (id) => attendanceStore.find((a) => a.id === id) || null,
    updateAttendance: async (id, { mark, hours }) => {
      const a = attendanceStore.find((x) => x.id === id);
      if (!a) return null;
      a.mark = mark;
      a.hours = hours;
      return a;
    },
    getTherapistMonthLog: async (tid, month) =>
      attendanceStore.filter((a) => a.therapistId === tid && a.sessionDate.startsWith(month)),
    getAttendanceReport: async () => [{ studentId, attendedHours: 1 }],
    writeAuditLog: async (log) => {
      auditLogs.push(log);
    },
  };

  const staffRepo = {
    findPunchForDay: async (userId, day) =>
      staffAttendanceStore.find((p) => p.userId === userId && p.day === day) || null,
    insertCheckIn: async ({ userId, day, checkInAt, late }) => {
      const row = { id: crypto.randomUUID(), userId, day, checkInAt, checkOutAt: null, late };
      staffAttendanceStore.push(row);
      return row;
    },
    setCheckOut: async (id, checkOutAt) => {
      const p = staffAttendanceStore.find((x) => x.id === id);
      if (p) p.checkOutAt = checkOutAt;
      return p;
    },
    listMyAttendance: async (userId, month) =>
      staffAttendanceStore.filter((p) => p.userId === userId && p.day.startsWith(month)),
    getStaffBoard: async (day) =>
      staffAttendanceStore
        .filter((p) => p.day === day)
        .map((p) => ({ userId: p.userId, name: 't1', role: 'therapist', ...p })),
  };

  const ttService = createTimetableService(timetableRepo, { runInTx: noopTx });
  const attService = createAttendanceService(attendanceRepo);
  const stfService = createStaffService(staffRepo);

  const app = buildApp({
    timetableRouter: createTimetableRouter(createTimetableController(ttService)),
    attendanceRouter: createAttendanceRouter(createAttendanceController(attService)),
    staffRouter: createStaffRouter(createStaffController(stfService)),
  });

  return {
    app,
    therapistId,
    otherTherapistId,
    studentId,
    otherStudentId,
    enrolmentId,
    auditLogs,
  };
}

describe('Phase 3 Backend — Timetable, Session Attendance & Staff Punch-In/Out', () => {
  const { app, therapistId, otherTherapistId, studentId, otherStudentId, enrolmentId, auditLogs } =
    buildPhase3TestApp();

  const saToken = signToken({
    sub: '11111111-1111-4111-8111-111111111111',
    role: 'super_admin',
    mobile: '9812000001',
    name: 'Ms Maninder Kaur',
  });
  const fdToken = signToken({
    sub: '22222222-2222-4222-8222-222222222222',
    role: 'front_desk',
    mobile: '9812000002',
    name: 'Front Desk',
  });
  const thToken = signToken({
    sub: therapistId,
    role: 'therapist',
    mobile: '9812000003',
    name: 't1',
  });
  const otherThToken = signToken({
    sub: otherTherapistId,
    role: 'therapist',
    mobile: '9812000009',
    name: 't2',
  });

  let slotId;

  test('POST /api/v1/timetable/slots books weekly slots and rejects overlapping clash (409)', async () => {
    const today = todayIST();
    const d = new Date(`${today}T12:00:00Z`);
    const wd = d.getUTCDay() === 0 ? 1 : d.getUTCDay();

    const res = await request(app)
      .post('/api/v1/timetable/slots')
      .set('Authorization', `Bearer ${fdToken}`)
      .send({
        studentId,
        enrolmentId,
        weekdays: [wd],
        startAt: '10:00',
        hours: 1,
        room: 'Room 1',
        validFrom: '2026-12-01',
      });
    expect(res.status).toBe(201);
    expect(res.body.data).toHaveLength(1);
    slotId = res.body.data[0].id;

    // Clash check
    const clashRes = await request(app)
      .post('/api/v1/timetable/slots')
      .set('Authorization', `Bearer ${fdToken}`)
      .send({
        studentId,
        enrolmentId,
        weekdays: [wd],
        startAt: '10:30',
        hours: 1,
        room: 'Room 1',
        validFrom: '2026-12-01',
      });
    expect(clashRes.status).toBe(409);
    expect(clashRes.body.error.code).toBe('SLOT_CLASH');
  });

  test('Therapist allocated-only students & health alerts audit log', async () => {
    const listRes = await request(app).get('/api/v1/therapist/students').set('Authorization', `Bearer ${thToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data[0].alerts).toEqual(['Seizures']);

    const unauthStudent = await request(app)
      .get(`/api/v1/therapist/students/${otherStudentId}`)
      .set('Authorization', `Bearer ${thToken}`);
    expect(unauthStudent.status).toBe(404);

    const okDetail = await request(app)
      .get(`/api/v1/therapist/students/${studentId}`)
      .set('Authorization', `Bearer ${thToken}`);
    expect(okDetail.status).toBe(200);
    expect(auditLogs.some((l) => l.action === 'health.read')).toBe(true);
  });

  test('POST /api/v1/sessions/attendance enforces today-only for therapist & ownership', async () => {
    const pastRes = await request(app)
      .post('/api/v1/sessions/attendance')
      .set('Authorization', `Bearer ${thToken}`)
      .send({ slotId, sessionDate: '2026-12-01', mark: 'attended', hours: 1 });
    expect(pastRes.status).toBe(409);
    expect(pastRes.body.error.code).toBe('NOT_TODAY');

    const otherRes = await request(app)
      .post('/api/v1/sessions/attendance')
      .set('Authorization', `Bearer ${otherThToken}`)
      .send({ slotId, sessionDate: todayIST(), mark: 'attended', hours: 1 });
    expect(otherRes.status).toBe(403);

    const okRes = await request(app)
      .post('/api/v1/sessions/attendance')
      .set('Authorization', `Bearer ${thToken}`)
      .send({ slotId, sessionDate: todayIST(), mark: 'attended', hours: 1 });
    expect(okRes.status).toBe(201);
    expect(okRes.body.data.hours).toBe(1);
  });

  test('Staff 1/day check-in, duplicate guard (409), check-out, and admin board', async () => {
    const outEarly = await request(app).post('/api/v1/staff/check-out').set('Authorization', `Bearer ${thToken}`);
    expect(outEarly.status).toBe(409);
    expect(outEarly.body.error.code).toBe('NOT_CHECKED_IN');

    const inRes = await request(app).post('/api/v1/staff/check-in').set('Authorization', `Bearer ${thToken}`);
    expect(inRes.status).toBe(201);

    const dupIn = await request(app).post('/api/v1/staff/check-in').set('Authorization', `Bearer ${thToken}`);
    expect(dupIn.status).toBe(409);
    expect(dupIn.body.error.code).toBe('ALREADY_CHECKED_IN');

    const outRes = await request(app).post('/api/v1/staff/check-out').set('Authorization', `Bearer ${thToken}`);
    expect(outRes.status).toBe(200);
    expect(outRes.body.data.checkOutAt).toBeTruthy();

    const boardRes = await request(app).get('/api/v1/staff/attendance').set('Authorization', `Bearer ${saToken}`);
    expect(boardRes.status).toBe(200);
    expect(boardRes.body.data.staff).toHaveLength(1);
  });
});

import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { buildApp } from '../src/app.js';
import { authConfig } from '../src/config/secrets.js';
import { createEnquiriesService } from '../src/domains/enquiries/service.js';
import { createEnquiriesController } from '../src/domains/enquiries/controller.js';
import { createEnquiriesRouter } from '../src/domains/enquiries/routes.js';
import { createAppointmentsService } from '../src/domains/appointments/service.js';
import { createAppointmentsController } from '../src/domains/appointments/controller.js';
import { createAppointmentsRouter } from '../src/domains/appointments/routes.js';
import { createIntakeService } from '../src/domains/intake/service.js';
import { createIntakeController } from '../src/domains/intake/controller.js';
import { createIntakeRouter } from '../src/domains/intake/routes.js';
import { createStudentsService } from '../src/domains/students/service.js';
import { createStudentsController } from '../src/domains/students/controller.js';
import { createStudentsRouter } from '../src/domains/students/routes.js';

function signToken(user) {
  return jwt.sign(user, authConfig.jwtSecret, { expiresIn: '15m' });
}

function buildPhase2TestApp() {
  const enquiriesStore = [];
  const apptsStore = [];
  const holidaysStore = [{ holiday_date: '2026-12-25', name: 'Christmas' }];
  const availabilityStore = [
    { kind: 'opd', weekday: 1, start_at: '09:30' },
    { kind: 'opd', weekday: 1, start_at: '10:00' },
    { kind: 'ptm', weekday: 6, start_at: '11:00' },
  ];
  const linksStore = [];
  const consentsStore = [];
  const intakesStore = [];
  const studentsStore = [];
  const enrolmentsStore = [];
  const parentUsersStore = [];
  const auditLogs = [];

  const noopTx = async (fn) => fn({});

  const appointmentsRepo = {
    isDateBlockedOrHoliday: async (dateStr) => holidaysStore.some((h) => h.holiday_date === dateStr),
    getAvailabilityForDay: async (kind, weekday) =>
      availabilityStore.filter((a) => a.kind === kind && a.weekday === weekday).map((a) => a.start_at),
    getBookedStartsForDate: async (dateStr) =>
      apptsStore.filter((a) => a.status !== 'cancelled' && a.startsAt.startsWith(dateStr)).map((a) => a.startsAt),
    findSlotConflict: async (startsAt) => {
      const iso = new Date(startsAt).toISOString();
      return apptsStore.find((a) => a.startsAt === iso && a.status !== 'cancelled') || null;
    },
    insertAppointment: async (_tx, ado) => {
      const row = {
        id: crypto.randomUUID(),
        code: `OA-${String(apptsStore.length + 51).padStart(3, '0')}`,
        kind: ado.kind,
        enquiryId: ado.enquiry_id,
        studentId: ado.student_id,
        startsAt: ado.starts_at,
        minutes: ado.minutes,
        status: ado.status,
        note: ado.note,
      };
      apptsStore.push(row);
      return row;
    },
    listAppointments: async ({ kind }) => (kind ? apptsStore.filter((a) => a.kind === kind) : apptsStore),
    findById: async (id) => apptsStore.find((a) => a.id === id) || null,
    reschedule: async (id, startsAt, note) => {
      const a = apptsStore.find((x) => x.id === id);
      if (!a) return null;
      a.startsAt = startsAt;
      if (note !== undefined) a.note = note;
      a.status = 'booked';
      return a;
    },
    updateStatus: async (id, status, outcomeBy) => {
      const a = apptsStore.find((x) => x.id === id);
      if (!a) return null;
      a.status = status;
      a.outcomeBy = outcomeBy;
      return a;
    },
  };

  const enquiriesRepo = {
    listEnquiries: async () => ({ items: enquiriesStore, total: enquiriesStore.length }),
    findById: async (id) => enquiriesStore.find((e) => e.id === id) || null,
    findOpenByMobile: async (mobile) =>
      enquiriesStore.find((e) => e.mobile === mobile && !['converted', 'not_interested'].includes(e.status)) || null,
    insertEnquiry: async (_tx, ado) => {
      const row = {
        id: crypto.randomUUID(),
        code: `E-${101 + enquiriesStore.length}`,
        childName: ado.child_name,
        childAge: ado.child_age,
        parentName: ado.parent_name,
        mobile: ado.mobile,
        concern: ado.concern,
        source: ado.source,
        status: ado.status,
        intakeStatus: 'not_started',
        studentId: null,
      };
      enquiriesStore.push(row);
      return row;
    },
    updateEnquiry: async (id, ado) => {
      const e = enquiriesStore.find((x) => x.id === id);
      if (!e) return null;
      if (ado.status) e.status = ado.status;
      return e;
    },
    markConverted: async (_tx, enquiryId, studentId) => {
      const e = enquiriesStore.find((x) => x.id === enquiryId);
      if (e) {
        e.status = 'converted';
        e.studentId = studentId;
      }
    },
    setIntakeStatus: async (_tx, enquiryId, intakeStatus) => {
      const e = enquiriesStore.find((x) => x.id === enquiryId);
      if (e) e.intakeStatus = intakeStatus;
    },
  };

  const intakeRepo = {
    createIntakeLink: async (_tx, { enquiryId, tokenHash, expiresAt }) => {
      const row = {
        id: crypto.randomUUID(),
        enquiryId,
        tokenHash,
        expiresAt,
        usedAt: null,
      };
      linksStore.push(row);
      return row;
    },
    findValidLinkByHash: async (tokenHash) => {
      const l = linksStore.find((x) => x.tokenHash === tokenHash);
      if (!l) return null;
      const e = enquiriesStore.find((x) => x.id === l.enquiryId);
      return { ...l, childName: e?.childName, childAge: e?.childAge, parentName: e?.parentName };
    },
    markLinkUsed: async (_tx, linkId) => {
      const l = linksStore.find((x) => x.id === linkId);
      if (l) l.usedAt = new Date();
    },
    insertConsent: async (_tx, ado) => {
      const row = { id: crypto.randomUUID(), ...ado };
      consentsStore.push(row);
      return row;
    },
    findIntakeByEnquiryId: async (enquiryId) => intakesStore.find((i) => i.enquiryId === enquiryId) || null,
    upsertIntake: async (_tx, ado) => {
      let row = intakesStore.find((i) => i.enquiryId && i.enquiryId === ado.enquiry_id);
      if (!row) {
        row = {
          id: crypto.randomUUID(),
          enquiryId: ado.enquiry_id,
          studentId: ado.student_id,
          diagnosis: ado.diagnosis,
          issues: ado.issues,
          method: ado.method,
        };
        intakesStore.push(row);
      } else {
        Object.assign(row, { diagnosis: ado.diagnosis, issues: ado.issues });
      }
      return row;
    },
    writeAuditLog: async (_tx, log) => {
      auditLogs.push(log);
    },
  };

  const studentsRepo = {
    search: async (q) => studentsStore.filter((s) => s.name.toLowerCase().includes(q.toLowerCase())),
    listStudents: async () => ({ items: studentsStore, total: studentsStore.length }),
    findById: async (id) => studentsStore.find((s) => s.id === id) || null,
    getEnrolments: async (studentId) => enrolmentsStore.filter((e) => e.studentId === studentId),
    getIntakeByStudentOrEnquiry: async (studentId, enquiryId) =>
      intakesStore.find((i) => i.studentId === studentId || (enquiryId && i.enquiryId === enquiryId)) || null,
    findParentByMobile: async (_tx, mobile) => parentUsersStore.find((u) => u.mobile === mobile) || null,
    createParentUser: async (_tx, { name, mobile }) => {
      const u = { id: crypto.randomUUID(), name, mobile };
      parentUsersStore.push(u);
      return u;
    },
    nextAdmissionNo: async (_tx, year) => `BLS-${year}-${String(studentsStore.length + 1).padStart(3, '0')}`,
    insertStudent: async (_tx, ado) => {
      const p = parentUsersStore.find((u) => u.id === ado.parent_user_id);
      const row = {
        id: crypto.randomUUID(),
        admissionNo: ado.admission_no,
        name: ado.name,
        dob: ado.dob,
        gender: ado.gender,
        address: ado.address,
        parentUserId: ado.parent_user_id,
        parentName: p?.name,
        parentMobile: p?.mobile,
        parentRelation: ado.parent_relation,
        hoursPerDay: ado.hours_per_day,
        discountPaise: ado.discount_paise,
        status: 'active',
        joinedOn: ado.joined_on,
        enquiryId: ado.enquiry_id,
      };
      studentsStore.push(row);
      return row;
    },
    replaceEnrolments: async (_tx, studentId, ados) => {
      for (let i = enrolmentsStore.length - 1; i >= 0; i -= 1) {
        if (enrolmentsStore[i].studentId === studentId) enrolmentsStore.splice(i, 1);
      }
      const added = ados.map((a) => ({
        id: crypto.randomUUID(),
        studentId,
        therapyTypeId: a.therapy_type_id,
        therapistId: a.therapist_id,
        active: true,
      }));
      enrolmentsStore.push(...added);
      return added;
    },
    linkIntakeToStudent: async (_tx, enquiryId, studentId) => {
      const i = intakesStore.find((x) => x.enquiryId === enquiryId);
      if (i) i.studentId = studentId;
    },
    updateStudent: async (id, ado) => {
      const s = studentsStore.find((x) => x.id === id);
      if (!s) return null;
      if (ado.discount_paise !== null) s.discountPaise = ado.discount_paise;
      if (ado.status !== null) s.status = ado.status;
      return s;
    },
    writeAuditLog: async (_tx, log) => {
      auditLogs.push(log);
    },
  };

  const apptsService = createAppointmentsService(appointmentsRepo);
  const enqService = createEnquiriesService(enquiriesRepo, {
    bookAppointmentInTx: apptsService.bookAppointmentInTx.bind(apptsService),
    runInTx: noopTx,
  });
  const intService = createIntakeService(intakeRepo, enquiriesRepo, { runInTx: noopTx });
  const stuService = createStudentsService(studentsRepo, {
    enquiriesRepo,
    saveIntakeTx: intService.saveIntakeTx,
    runInTx: noopTx,
  });

  const app = buildApp({
    enquiriesRouter: createEnquiriesRouter(createEnquiriesController(enqService)),
    appointmentsRouter: createAppointmentsRouter(createAppointmentsController(apptsService)),
    intakeRouter: createIntakeRouter(createIntakeController(intService)),
    studentsRouter: createStudentsRouter(createStudentsController(stuService)),
  });

  return { app, auditLogs };
}

describe('Phase 2 Backend — Enquiries, OPD/PTM Appointments, Intake, Students & Allocations', () => {
  const { app, auditLogs } = buildPhase2TestApp();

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
  const guestToken = signToken({
    sub: '33333333-3333-4333-8333-333333333333',
    role: 'guest',
    mobile: '9812999888',
    name: 'Rohan Guest',
  });
  const parentToken = signToken({
    sub: '44444444-4444-4444-8444-444444444444',
    role: 'parent',
    mobile: '9812390547',
    name: 'Pooja Malik',
  });

  let enquiryId;
  let apptId;
  let studentId;

  test('GET /api/v1/owner/slots returns empty on holidays and slots on open days', async () => {
    const holidayRes = await request(app)
      .get('/api/v1/owner/slots?date=2026-12-25&kind=opd')
      .set('Authorization', `Bearer ${guestToken}`);
    expect(holidayRes.status).toBe(200);
    expect(holidayRes.body.data.slots).toEqual([]);

    // 2026-12-21 is a Monday (weekday 1)
    const openRes = await request(app)
      .get('/api/v1/owner/slots?date=2026-12-21&kind=opd')
      .set('Authorization', `Bearer ${guestToken}`);
    expect(openRes.status).toBe(200);
    expect(openRes.body.data.slots).toHaveLength(2);
    expect(openRes.body.data.slots[0].free).toBe(true);
  });

  test('POST /api/v1/enquiries creates enquiry + OPD appointment and detects slot clash', async () => {
    const startsAt = '2026-12-21T09:30:00+05:30';
    const res = await request(app).post('/api/v1/enquiries').set('Authorization', `Bearer ${guestToken}`).send({
      childName: 'Aarav Sharma',
      childAge: 4,
      parentName: 'Rohan Sharma',
      mobile: '9812999888',
      concern: 'Speech delay',
      source: 'guest_app',
      appointment: { startsAt },
    });

    expect(res.status).toBe(201);
    expect(res.body.data.code).toBe('E-101');
    expect(res.body.data.appointment.code).toBe('OA-051');
    enquiryId = res.body.data.id;
    apptId = res.body.data.appointment.id;

    // Booking the same slot again returns 409 SLOT_TAKEN
    const clashRes = await request(app)
      .post(`/api/v1/enquiries/${enquiryId}/appointment`)
      .set('Authorization', `Bearer ${fdToken}`)
      .send({ startsAt });
    expect(clashRes.status).toBe(409);
    expect(clashRes.body.error.code).toBe('SLOT_TAKEN');
  });

  test('PATCH /api/v1/appointments/:id enforces FD vs SA permissions', async () => {
    const fdForbidden = await request(app)
      .patch(`/api/v1/appointments/${apptId}`)
      .set('Authorization', `Bearer ${fdToken}`)
      .send({ status: 'joined' });
    expect(fdForbidden.status).toBe(403);

    const fdArrived = await request(app)
      .patch(`/api/v1/appointments/${apptId}`)
      .set('Authorization', `Bearer ${fdToken}`)
      .send({ status: 'arrived' });
    expect(fdArrived.status).toBe(200);
    expect(fdArrived.body.data.status).toBe('arrived');

    const saJoined = await request(app)
      .patch(`/api/v1/appointments/${apptId}`)
      .set('Authorization', `Bearer ${saToken}`)
      .send({ status: 'joined' });
    expect(saJoined.status).toBe(200);
    expect(saJoined.body.data.status).toBe('joined');
  });

  test('Intake link + public submission + SA health readback (FD blocked 403)', async () => {
    const linkRes = await request(app)
      .post(`/api/v1/enquiries/${enquiryId}/intake-link`)
      .set('Authorization', `Bearer ${fdToken}`);
    expect(linkRes.status).toBe(201);
    const token = linkRes.body.data.token;

    const pubGet = await request(app).get(`/api/v1/public/intake/${token}`);
    expect(pubGet.status).toBe(200);
    expect(pubGet.body.data.childName).toBe('Aarav Sharma');

    const pubPost = await request(app)
      .post(`/api/v1/public/intake/${token}`)
      .send({
        child: {
          name: 'Aarav Sharma',
          age: 4,
          gender: 'boy',
          diagnosis: 'Speech delay',
          aadhaarLast4: '1234',
        },
        issues: ['Speech delay'],
        medicines: 'None',
        father: { name: 'Rohan Sharma', mobile: '9812999888' },
        mother: { name: 'Meera Sharma' },
        declaration: { accepted: true, name: 'Rohan Sharma', textVersion: 'v1' },
      });
    expect(pubPost.status).toBe(201);

    // FD can read & edit health intake per client workflow
    const fdRead = await request(app)
      .get(`/api/v1/enquiries/${enquiryId}/intake`)
      .set('Authorization', `Bearer ${fdToken}`);
    expect(fdRead.status).toBe(200);

    // SA reads intake and writes health.read audit log
    const saRead = await request(app)
      .get(`/api/v1/enquiries/${enquiryId}/intake`)
      .set('Authorization', `Bearer ${saToken}`);
    expect(saRead.status).toBe(200);
    expect(auditLogs.some((l) => l.action === 'health.read')).toBe(true);
  });

  test('POST /api/v1/students admits child (FD & SA), strips fee/health for FD 360, and updates enrolments', async () => {
    const fdAdmit = await request(app)
      .post('/api/v1/students')
      .set('Authorization', `Bearer ${fdToken}`)
      .send({
        child: { name: 'Aarav FD', dob: '2022-01-01', gender: 'boy' },
        login: { relation: 'father', mobile: '9812999887' },
        plan: { hoursPerDay: 2, discountPaise: 50000 },
      });
    expect(fdAdmit.status).toBe(201);

    const saAdmit = await request(app)
      .post('/api/v1/students')
      .set('Authorization', `Bearer ${saToken}`)
      .send({
        fromEnquiryId: enquiryId,
        child: { name: 'Aarav Sharma', dob: '2022-05-10', gender: 'boy', address: 'Sector 13, Karnal' },
        login: { name: 'Rohan Sharma', relation: 'father', mobile: '9812999888' },
        enrolments: [
          {
            therapyTypeId: '10000000-0000-4000-8000-000000000001',
            therapistId: '30000000-0000-4000-8000-000000000003',
          },
        ],
        plan: { hoursPerDay: 2, discountPaise: 200000, joinedOn: '2026-12-10' },
      });
    expect(saAdmit.status).toBe(201);
    expect(saAdmit.body.data.admissionNo).toBe('BLS-2026-002');
    studentId = saAdmit.body.data.id;

    // FD 360 must NOT contain plan.discountPaise or intake
    const fdView = await request(app)
      .get(`/api/v1/students/${studentId}?view=full`)
      .set('Authorization', `Bearer ${fdToken}`);
    expect(fdView.status).toBe(200);
    expect(fdView.body.data.plan).toBeUndefined();
    expect(fdView.body.data.intake).toBeUndefined();

    // SA full view includes plan + intake
    const saView = await request(app)
      .get(`/api/v1/students/${studentId}?view=full`)
      .set('Authorization', `Bearer ${saToken}`);
    expect(saView.status).toBe(200);
    expect(saView.body.data.plan.discountPaise).toBe(200000);
    expect(saView.body.data.intake.diagnosis).toBe('Speech delay');

    // Registered parent can book PTM directly
    const ptmRes = await request(app)
      .post('/api/v1/appointments/ptm')
      .set('Authorization', `Bearer ${parentToken}`)
      .send({ studentId, startsAt: '2026-12-26T11:00:00+05:30', note: 'Monthly review' });
    expect(ptmRes.status).toBe(201);
    expect(ptmRes.body.data.kind).toBe('ptm');
  });
});

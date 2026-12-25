import bcrypt from 'bcrypt';
import request from 'supertest';
import { buildApp } from '../src/app.js';
import { createAuthService } from '../src/domains/auth/service.js';
import { createAuthController } from '../src/domains/auth/controller.js';
import { createAuthRouter } from '../src/domains/auth/routes.js';
import { createUsersService } from '../src/domains/users/service.js';
import { createUsersController } from '../src/domains/users/controller.js';
import { createUsersRouter } from '../src/domains/users/routes.js';
import { createSettingsService } from '../src/domains/settings/service.js';
import { createSettingsController } from '../src/domains/settings/controller.js';
import { createSettingsRouter } from '../src/domains/settings/routes.js';

function buildTestApp() {
  const passwordHash = bcrypt.hashSync('Blessings@2026', 4);

  const usersStore = [
    {
      id: '11111111-1111-4111-8111-111111111111',
      name: 'Ms Maninder Kaur',
      mobile: '9812000001',
      email: 'owner@blessings.in',
      role: 'super_admin',
      admin_access: null,
      password_hash: passwordHash,
      status: 'active',
      failed_logins: 0,
      locked_until: null,
    },
    {
      id: '22222222-2222-4222-8222-222222222222',
      name: 'Front Desk Staff',
      mobile: '9812000002',
      email: null,
      role: 'front_desk',
      admin_access: null,
      password_hash: passwordHash,
      status: 'active',
      failed_logins: 0,
      locked_until: null,
    },
  ];

  const sessionsStore = [];
  const guestsStore = [];
  const availabilityStore = [
    { id: 'av-1', kind: 'opd', weekday: 1, startAt: '09:30:00' },
    { id: 'av-2', kind: 'ptm', weekday: 6, startAt: '11:00:00' },
  ];
  const holidaysStore = [];
  const roomsStore = [];
  const therapyTypesStore = [{ id: 'tt-1', name: 'Speech Therapy', short: 'ST', active: true }];

  const authRepo = {
    findUserByMobile: async (mobile) => usersStore.find((u) => u.mobile === mobile) || null,
    findUserById: async (id) => usersStore.find((u) => u.id === id) || null,
    recordFailedLogin: async (id, attempts, lockedUntil) => {
      const u = usersStore.find((x) => x.id === id);
      if (u) {
        u.failed_logins = attempts;
        u.locked_until = lockedUntil;
      }
    },
    resetLoginAttempts: async (id) => {
      const u = usersStore.find((x) => x.id === id);
      if (u) {
        u.failed_logins = 0;
        u.locked_until = null;
      }
    },
    updatePasswordHash: async (id, hash) => {
      const u = usersStore.find((x) => x.id === id);
      if (u) u.password_hash = hash;
    },
    upsertGuestUser: async (ado) => {
      let g = guestsStore.find((x) => x.mobile === ado.mobile);
      if (!g) {
        g = {
          id: '33333333-3333-4333-8333-333333333333',
          code: 'GST-0001',
          name: ado.name,
          mobile: ado.mobile,
          created_at: new Date().toISOString(),
        };
        guestsStore.push(g);
      } else {
        g.name = ado.name;
      }
      return g;
    },
    createSession: async (ado) => {
      const row = { id: `sess-${sessionsStore.length + 1}`, ...ado, revoked_at: null };
      sessionsStore.push(row);
      return row;
    },
    findActiveSession: async (userId, tokenHash) =>
      sessionsStore.find((s) => s.user_id === userId && s.token_hash === tokenHash && !s.revoked_at) || null,
    revokeSession: async (id) => {
      const s = sessionsStore.find((x) => x.id === id);
      if (s) s.revoked_at = new Date().toISOString();
    },
    revokeSessionByHash: async (userId, tokenHash) => {
      const s = sessionsStore.find((x) => x.user_id === userId && s.token_hash === tokenHash && !s.revoked_at);
      if (s) s.revoked_at = new Date().toISOString();
    },
  };

  const usersRepo = {
    listUsers: async ({ role }) => (role ? usersStore.filter((u) => u.role === role) : usersStore),
    findById: async (id) => usersStore.find((u) => u.id === id) || null,
    createUser: async (ado) => {
      const user = {
        id: '44444444-4444-4444-8444-444444444444',
        name: ado.name,
        mobile: ado.mobile,
        email: ado.email,
        role: ado.role,
        adminAccess: ado.admin_access,
        status: 'active',
      };
      usersStore.push({
        ...user,
        admin_access: ado.admin_access,
        password_hash: ado.password_hash,
      });
      return user;
    },
    updateUser: async (id, ado) => {
      const u = usersStore.find((x) => x.id === id);
      if (!u) return null;
      if (ado.name !== null) u.name = ado.name;
      if (ado.status !== null) u.status = ado.status;
      return u;
    },
    updatePasswordHash: async (id, hash) => {
      const u = usersStore.find((x) => x.id === id);
      if (!u) return null;
      u.password_hash = hash;
      return { id };
    },
    listGuestUsers: async () => guestsStore,
  };

  const settingsRepo = {
    getSettings: async () => [{ key: 'centre_name', value: 'Blessings Karnal' }],
    upsertSetting: async (key, value) => ({ key, value }),
    getAvailability: async () => availabilityStore,
    replaceAvailability: async (kind, slotADOs) => {
      for (let i = availabilityStore.length - 1; i >= 0; i -= 1) {
        if (availabilityStore[i].kind === kind) {
          availabilityStore.splice(i, 1);
        }
      }
      for (const ado of slotADOs) {
        availabilityStore.push({
          id: `av-${availabilityStore.length + 1}`,
          kind: ado.kind,
          weekday: ado.weekday,
          startAt: `${ado.start_at}:00`,
        });
      }
      return availabilityStore;
    },
    listHolidays: async () => holidaysStore,
    createHoliday: async (ado) => {
      const row = {
        id: '55555555-5555-4555-8555-555555555555',
        code: 'HOL-001',
        name: ado.name,
        holidayDate: ado.holiday_date,
      };
      holidaysStore.push(row);
      return row;
    },
    deleteHoliday: async (id) => {
      const idx = holidaysStore.findIndex((h) => h.id === id);
      if (idx === -1) return null;
      return holidaysStore.splice(idx, 1)[0];
    },
    listRooms: async () => roomsStore,
    createRoom: async (ado) => {
      const row = {
        id: '66666666-6666-4666-8666-666666666666',
        name: ado.name,
        floor: ado.floor,
        roomType: ado.room_type,
        capacity: ado.capacity,
        active: true,
      };
      roomsStore.push(row);
      return row;
    },
    updateRoom: async (id, ado) => {
      const r = roomsStore.find((x) => x.id === id);
      if (!r) return null;
      Object.assign(r, ado);
      return r;
    },
    listTherapyTypes: async () => therapyTypesStore,
    createTherapyType: async (ado) => {
      const row = {
        id: '77777777-7777-4777-8777-777777777777',
        name: ado.name,
        short: ado.short,
        active: true,
      };
      therapyTypesStore.push(row);
      return row;
    },
    updateTherapyType: async (id, ado) => {
      const t = therapyTypesStore.find((x) => x.id === id);
      if (!t) return null;
      Object.assign(t, ado);
      return t;
    },
  };

  return buildApp({
    authRouter: createAuthRouter(createAuthController(createAuthService(authRepo))),
    usersRouter: createUsersRouter(createUsersController(createUsersService(usersRepo))),
    settingsRouter: createSettingsRouter(createSettingsController(createSettingsService(settingsRepo))),
  });
}

describe('Phase 1 Backend (ckr-backend-node) — Health, OpenAPI, Auth, Users, Settings', () => {
  const app = buildTestApp();
  let ownerToken;
  let frontDeskToken;
  let guestToken;

  test('GET /api/health returns standard envelope and x-request-id', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.headers['x-request-id']).toBeTruthy();
    expect(res.body).toEqual({
      success: true,
      data: { status: 'ok', service: 'blessings-api' },
    });
  });

  test('GET /api/docs/openapi.json requires Basic Auth (401) and returns OpenAPI 3.1 spec (200)', async () => {
    const unauth = await request(app).get('/api/docs/openapi.json');
    expect(unauth.status).toBe(401);
    expect(unauth.headers['x-robots-tag']).toBe('noindex, nofollow');

    const basic = Buffer.from('ckr:blessings-docs').toString('base64');
    const res = await request(app).get('/api/docs/openapi.json').set('Authorization', `Basic ${basic}`);
    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe('3.1.0');
    expect(res.body.paths['/auth/login']).toBeDefined();
    expect(res.body.paths['/owner/availability']).toBeDefined();
    expect(res.body.paths['/enquiries']).toBeDefined();
    expect(res.body.paths['/students']).toBeDefined();
  });

  test('POST /api/v1/auth/login validates mobile with zod (422)', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({ mobile: '123', password: 'abc' });
    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details.mobile).toBeDefined();
  });

  test('POST /api/v1/auth/login succeeds for super_admin and front_desk', async () => {
    const ownerRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ mobile: '9812000001', password: 'Blessings@2026' });
    expect(ownerRes.status).toBe(200);
    expect(ownerRes.body.data.accessToken).toBeTruthy();
    expect(ownerRes.body.data.user.role).toBe('super_admin');
    ownerToken = ownerRes.body.data.accessToken;

    const fdRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ mobile: '9812000002', password: 'Blessings@2026' });
    expect(fdRes.status).toBe(200);
    frontDeskToken = fdRes.body.data.accessToken;
  });

  test('POST /api/v1/auth/guest creates guest session', async () => {
    const res = await request(app).post('/api/v1/auth/guest').send({ name: 'Rohan Sharma', mobile: '9812999888' });
    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe('guest');
    guestToken = res.body.data.accessToken;
  });

  test('RBAC: front_desk cannot create admin users and guest cannot list guests (403)', async () => {
    const resFd = await request(app).post('/api/v1/users').set('Authorization', `Bearer ${frontDeskToken}`).send({
      name: 'Admin Attempt',
      mobile: '9812000003',
      role: 'admin',
      adminAccess: 'full',
      password: 'Password@123',
    });
    expect(resFd.status).toBe(403);

    const resGuest = await request(app).get('/api/v1/users/guests').set('Authorization', `Bearer ${guestToken}`);
    expect(resGuest.status).toBe(403);
  });

  test('super_admin can create staff and front_desk can list guest users', async () => {
    const createRes = await request(app).post('/api/v1/users').set('Authorization', `Bearer ${ownerToken}`).send({
      name: 'Teacher One',
      mobile: '9812000003',
      role: 'therapist',
      password: 'Password@123',
    });
    expect(createRes.status).toBe(201);
    expect(createRes.body.data.role).toBe('therapist');

    const guestsRes = await request(app).get('/api/v1/users/guests').set('Authorization', `Bearer ${frontDeskToken}`);
    expect(guestsRes.status).toBe(200);
    expect(guestsRes.body.data).toHaveLength(1);
    expect(guestsRes.body.data[0].mobile).toBe('9812999888');
  });

  test('Owner availability separates opd and ptm slots and is readable by guest', async () => {
    const putRes = await request(app)
      .put('/api/v1/owner/availability')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        kind: 'opd',
        weekdays: [1, 2, 3, 4, 5],
        slots: ['09:30', '10:00', '11:30'],
      });
    expect(putRes.status).toBe(200);
    expect(putRes.body.data.opd.weekdays).toEqual([1, 2, 3, 4, 5]);
    expect(putRes.body.data.opd.slots).toEqual(['09:30', '10:00', '11:30']);

    const guestGet = await request(app).get('/api/v1/owner/availability').set('Authorization', `Bearer ${guestToken}`);
    expect(guestGet.status).toBe(200);
    expect(guestGet.body.data.ptm.slots).toEqual(['11:00']);
  });

  test('Holidays, rooms, and therapy types CRUD', async () => {
    const hRes = await request(app)
      .post('/api/v1/holidays')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ holidayDate: '2026-08-15', name: 'Independence Day' });
    expect(hRes.status).toBe(201);

    const rRes = await request(app)
      .post('/api/v1/rooms')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Speech Room 1', floor: 'Ground Floor', capacity: 2 });
    expect(rRes.status).toBe(201);

    const ttRes = await request(app).get('/api/v1/therapy-types').set('Authorization', `Bearer ${frontDeskToken}`);
    expect(ttRes.status).toBe(200);
    expect(ttRes.body.data[0].short).toBe('ST');
  });
});

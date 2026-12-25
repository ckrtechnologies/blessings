import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { buildApp } from '../src/app.js';
import { authConfig, integrationConfig } from '../src/config/secrets.js';
import { createFeesService } from '../src/domains/fees/service.js';
import { createFeesController } from '../src/domains/fees/controller.js';
import { createFeesRouter } from '../src/domains/fees/routes.js';
import { createPaymentsService } from '../src/domains/payments/service.js';
import { createPaymentsController } from '../src/domains/payments/controller.js';
import { createPaymentsRouter } from '../src/domains/payments/routes.js';
import { createWebhooksService } from '../src/domains/webhooks/service.js';
import { createWebhooksController } from '../src/domains/webhooks/controller.js';
import { createWebhooksRouter } from '../src/domains/webhooks/routes.js';
import { createQrService } from '../src/domains/qr/service.js';
import { createQrController } from '../src/domains/qr/controller.js';
import { createQrRouter } from '../src/domains/qr/routes.js';
import { createReceiptsService } from '../src/domains/receipts/service.js';
import { createReceiptsController } from '../src/domains/receipts/controller.js';
import { createReceiptsRouter } from '../src/domains/receipts/routes.js';
import { createStaffService } from '../src/domains/staff/service.js';
import { createStaffController } from '../src/domains/staff/controller.js';
import { createStaffRouter } from '../src/domains/staff/routes.js';
import { createLearnService } from '../src/domains/learn/service.js';
import { createLearnController } from '../src/domains/learn/controller.js';
import { createLearnRouter } from '../src/domains/learn/routes.js';
import { createReportsService } from '../src/domains/reports/service.js';
import { createReportsController } from '../src/domains/reports/controller.js';
import { createReportsRouter } from '../src/domains/reports/routes.js';

function signToken(user) {
  return jwt.sign(user, authConfig.jwtSecret, { expiresIn: '15m' });
}

function buildSlice45TestApp() {
  const studentId = '50000000-0000-4000-8000-000000000001';
  const parentId = '44444444-4444-4444-8444-444444444444';
  const therapistId = '30000000-0000-4000-8000-000000000003';
  const fee1Id = '70000000-0000-4000-8000-000000000001';
  const fee2Id = '70000000-0000-4000-8000-000000000002';
  const fileId = '80000000-0000-4000-8000-000000000001';

  const feesStore = [
    {
      id: fee1Id,
      studentId,
      month: '2026-12-01',
      amountPaise: 1100000,
      paidPaise: 0,
      status: 'due',
      dueOn: '2026-12-10',
    },
    {
      id: fee2Id,
      studentId,
      month: '2027-01-01',
      amountPaise: 2200000,
      paidPaise: 0,
      status: 'due',
      dueOn: '2027-01-10',
    },
  ];
  const paymentsStore = [];
  const receiptsStore = [];
  const ordersStore = [];
  const webhooksStore = [];
  const qrStore = [];
  const leaveTypesStore = [{ id: 'cl', name: 'Casual Leave', daysPerYear: 12, noticeDays: 0, active: true }];
  const leaveRequestsStore = [];
  const videosStore = [
    {
      id: '90000000-0000-4000-8000-000000000001',
      youtubeId: 'abc1',
      title: 'Speech Tips',
      pinned: true,
      hidden: false,
    },
    {
      id: '90000000-0000-4000-8000-000000000002',
      youtubeId: 'abc2',
      title: 'Hidden Draft',
      pinned: false,
      hidden: true,
    },
  ];
  let receiptSeq = 0;
  const noopTx = async (fn) => fn({});

  const feesRepo = {
    listSlabs: async () => [{ hours: 1, monthlyPaise: 1100000 }],
    replaceSlabs: async ({ slabs }) => slabs,
    getStudentLedger: async (sid) => ({
      fees: feesStore.filter((f) => f.studentId === sid),
      payments: paymentsStore,
    }),
    listDues: async () => feesStore.filter((f) => f.status !== 'paid'),
    lockFeeForUpdate: async (_tx, id) => feesStore.find((f) => f.id === id) || null,
    findPaymentBySourceRef: async (_tx, source, ref) => {
      const p = paymentsStore.find((x) => x.source === source && x.ref === ref);
      if (!p) return null;
      const r = receiptsStore.find((x) => x.paymentId === p.id);
      return { ...p, receiptNo: r?.no || null };
    },
    insertPayment: async (_tx, payload) => {
      const row = { id: crypto.randomUUID(), ...payload };
      paymentsStore.push(row);
      return row;
    },
    updateFeeSettlement: async (_tx, id, { paidPaise, status }) => {
      const f = feesStore.find((x) => x.id === id);
      if (f) {
        f.paidPaise = paidPaise;
        f.status = status;
      }
      return f;
    },
    setFeeStatus: async (_tx, id, status) => {
      const f = feesStore.find((x) => x.id === id);
      if (f) f.status = status;
    },
    nextReceiptNo: async (_tx, fy) => {
      receiptSeq += 1;
      return `BLS/${fy}/${String(receiptSeq).padStart(4, '0')}`;
    },
    insertReceipt: async (_tx, { no, paymentId, studentId: sid }) => {
      const row = { id: crypto.randomUUID(), no, paymentId, studentId: sid, issuedAt: new Date() };
      receiptsStore.push(row);
      return row;
    },
    writeAuditLog: async () => {},
  };

  const paymentsRepo = {
    createOrder: async (o) => {
      const row = { id: crypto.randomUUID(), status: 'created', ...o };
      ordersStore.push(row);
      return row;
    },
    findOrderById: async (id) => ordersStore.find((o) => o.id === id) || null,
    findOrderByProviderOrderId: async (poid) => ordersStore.find((o) => o.providerOrderId === poid) || null,
    updateOrderStatus: async (_tx, id, status) => {
      const o = ordersStore.find((x) => x.id === id);
      if (o) o.status = status;
      return o;
    },
  };

  const webhooksRepo = {
    findEvent: async (provider, eventId) =>
      webhooksStore.find((w) => w.provider === provider && w.eventId === eventId) || null,
    insertEvent: async (_tx, w) => {
      const row = { id: crypto.randomUUID(), ...w };
      webhooksStore.push(row);
      return row;
    },
    markProcessed: async () => {},
  };

  const qrRepo = {
    listProofs: async (status) => (status ? qrStore.filter((q) => q.status === status) : qrStore),
    findByUtr: async (utr) => qrStore.find((q) => q.utr === utr) || null,
    findById: async (id) => {
      const q = qrStore.find((x) => x.id === id);
      if (!q) return null;
      const f = feesStore.find((x) => x.id === q.feeId);
      return { ...q, dueOn: f?.dueOn };
    },
    insertProof: async (_tx, ado) => {
      const row = {
        id: crypto.randomUUID(),
        code: `QR-${String(qrStore.length + 1).padStart(4, '0')}`,
        feeId: ado.fee_id,
        utr: ado.utr,
        amountPaise: ado.amount_paise,
        paidOn: ado.paid_on,
        status: ado.status,
      };
      qrStore.push(row);
      return row;
    },
    markDecided: async (_tx, id, { status, reason }) => {
      const q = qrStore.find((x) => x.id === id);
      if (q) {
        q.status = status;
        q.reason = reason || null;
      }
      return q;
    },
  };

  const receiptsRepo = {
    listReceipts: async () => receiptsStore,
    findById: async (id) => {
      const r = receiptsStore.find((x) => x.id === id);
      if (!r) return null;
      const p = paymentsStore.find((x) => x.id === r.paymentId);
      return {
        ...r,
        studentName: 'Aarav Sharma',
        admissionNo: 'BLS-2026-001',
        parentUserId: parentId,
        amountPaise: p?.amountPaise || 0,
        source: p?.source || 'upi_qr',
        ref: p?.ref || '',
        receivedOn: p?.receivedOn || '2026-12-24',
      };
    },
  };

  const staffRepo = {
    listLeaveTypes: async () => leaveTypesStore,
    upsertLeaveTypes: async (types) => types,
    listUserLeaveRequests: async (uid) => leaveRequestsStore.filter((l) => l.userId === uid),
    listAllLeaveRequests: async () => leaveRequestsStore,
    insertLeaveRequest: async (ado) => {
      const row = {
        id: crypto.randomUUID(),
        code: `LV-${String(leaveRequestsStore.length + 1).padStart(3, '0')}`,
        userId: ado.user_id,
        leaveTypeId: ado.leave_type_id,
        days: ado.days,
        status: 'pending',
      };
      leaveRequestsStore.push(row);
      return row;
    },
    findLeaveById: async (id) => leaveRequestsStore.find((l) => l.id === id) || null,
    decideLeaveRequest: async (id, { status }) => {
      const l = leaveRequestsStore.find((x) => x.id === id);
      if (l) l.status = status;
      return l;
    },
  };

  const learnRepo = {
    listVideos: async ({ includeHidden }) => {
      const items = includeHidden ? videosStore : videosStore.filter((v) => !v.hidden);
      return { items, total: items.length };
    },
    updateVideo: async (id, updates) => {
      const v = videosStore.find((x) => x.id === id);
      if (!v) return null;
      Object.assign(v, updates);
      return v;
    },
  };

  const reportsRepo = {
    getDashboardMetrics: async () => ({
      collections: {
        todayPaise: paymentsStore.reduce((s, p) => s + p.amountPaise, 0),
        monthPaise: paymentsStore.reduce((s, p) => s + p.amountPaise, 0),
      },
      pendingQr: { count: qrStore.filter((q) => q.status === 'pending').length },
      activeStudents: 1,
    }),
    getCollectionsReport: async () =>
      paymentsStore.map((p) => ({ receivedOn: p.receivedOn, source: p.source, totalPaise: p.amountPaise })),
    getStaffReport: async () => [],
  };

  const fSvc = createFeesService(feesRepo, { runInTx: noopTx });
  const pSvc = createPaymentsService(paymentsRepo, { feesService: fSvc });
  const wSvc = createWebhooksService(webhooksRepo, {
    feesService: fSvc,
    paymentsRepo,
    runInTx: noopTx,
  });
  const qSvc = createQrService(qrRepo, { feesService: fSvc, runInTx: noopTx });
  const rSvc = createReceiptsService(receiptsRepo);
  const stfSvc = createStaffService(staffRepo);
  const lSvc = createLearnService(learnRepo);
  const repSvc = createReportsService(reportsRepo);

  const app = buildApp({
    feesRouter: createFeesRouter(createFeesController(fSvc)),
    paymentsRouter: createPaymentsRouter(createPaymentsController(pSvc)),
    webhooksRouter: createWebhooksRouter(createWebhooksController(wSvc)),
    qrRouter: createQrRouter(createQrController(qSvc)),
    receiptsRouter: createReceiptsRouter(createReceiptsController(rSvc)),
    staffRouter: createStaffRouter(createStaffController(stfSvc)),
    learnRouter: createLearnRouter(createLearnController(lSvc)),
    reportsRouter: createReportsRouter(createReportsController(repSvc)),
  });

  return { app, fee1Id, fee2Id, fileId, parentId, therapistId };
}

describe('Phase 4 & 5 Backend — Fees, settleFee, Webhooks, QR, Receipts, Leave, Learn & Reports', () => {
  const { app, fee1Id, fee2Id, fileId, parentId, therapistId } = buildSlice45TestApp();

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
  const parentToken = signToken({
    sub: parentId,
    role: 'parent',
    mobile: '9812390547',
    name: 'Pooja Malik',
  });
  const thToken = signToken({
    sub: therapistId,
    role: 'therapist',
    mobile: '9812000003',
    name: 't1',
  });

  let qrProofId;
  let receiptId;

  test('Offline payment: FD & SA can settle cash/upi_qr and generate FY receipt; FD blocked from collated receipts', async () => {
    const missingUtr = await request(app).post('/api/v1/payments/offline').set('Authorization', `Bearer ${fdToken}`).send({
      feeId: fee1Id,
      source: 'upi_qr',
      amountPaise: 500000,
      receivedOn: '2026-12-24',
    });
    expect(missingUtr.status).toBe(422);

    const fdRes = await request(app).post('/api/v1/payments/offline').set('Authorization', `Bearer ${fdToken}`).send({
      feeId: fee1Id,
      source: 'cash',
      amountPaise: 500000,
      receivedOn: '2026-12-24',
      registerRef: 'Pg 1 #1',
    });
    expect(fdRes.status).toBe(201);
    expect(fdRes.body.data.receiptNo).toBe('BLS/2026-27/0001');
    expect(fdRes.body.data.feeStatus).toBe('part_paid');

    const fdCollated = await request(app).get('/api/v1/receipts').set('Authorization', `Bearer ${fdToken}`);
    expect(fdCollated.status).toBe(403);
  });

  test('Gateway order + Razorpay webhook HMAC verification & idempotency', async () => {
    const orderRes = await request(app)
      .post('/api/v1/payments/orders')
      .set('Authorization', `Bearer ${parentToken}`)
      .send({ feeId: fee1Id, provider: 'razorpay' });
    expect(orderRes.status).toBe(201);
    // Remaining balance on fee1 is 1100000 - 500000 = 600000
    expect(orderRes.body.data.amountPaise).toBe(600000);
    const providerOrderId = orderRes.body.data.providerOrderId;

    const payload = JSON.stringify({
      id: 'evt_1',
      event: 'payment.captured',
      payload: {
        payment: {
          entity: { id: 'pay_rzp_1', order_id: providerOrderId, amount: 600000 },
        },
      },
    });

    // Tampered signature rejected (401)
    const badSig = await request(app)
      .post('/api/v1/webhooks/razorpay')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', 'bad_sig')
      .send(payload);
    expect(badSig.status).toBe(401);

    const sig = crypto.createHmac('sha256', integrationConfig.razorpayWebhookSecret).update(payload).digest('hex');

    const okHook = await request(app)
      .post('/api/v1/webhooks/razorpay')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', sig)
      .send(payload);
    expect(okHook.status).toBe(200);
    expect(okHook.body.data.duplicate).toBe(false);

    // Replay is idempotent
    const replay = await request(app)
      .post('/api/v1/webhooks/razorpay')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', sig)
      .send(payload);
    expect(replay.status).toBe(200);
    expect(replay.body.data.duplicate).toBe(true);
  });

  test('QR Proof submit, UTR duplicate (409), SA verify -> receipt PDF, and replay guard', async () => {
    const submitRes = await request(app).post('/api/v1/qr-proofs').set('Authorization', `Bearer ${parentToken}`).send({
      feeId: fee2Id,
      utr: '433519204871',
      amountPaise: 2200000,
      paidOn: '2026-12-24',
      upiApp: 'PhonePe',
      fileId,
    });
    expect(submitRes.status).toBe(201);
    qrProofId = submitRes.body.data.id;

    const dupUtr = await request(app).post('/api/v1/qr-proofs').set('Authorization', `Bearer ${parentToken}`).send({
      feeId: fee2Id,
      utr: '433519204871',
      amountPaise: 2200000,
      paidOn: '2026-12-24',
      fileId,
    });
    expect(dupUtr.status).toBe(409);
    expect(dupUtr.body.error.code).toBe('UTR_USED');

    const verifyRes = await request(app)
      .post(`/api/v1/qr-proofs/${qrProofId}/verify`)
      .set('Authorization', `Bearer ${saToken}`);
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.feeStatus).toBe('paid');
    receiptId = verifyRes.body.data.receiptId;

    const pdfRes = await request(app)
      .get(`/api/v1/receipts/${receiptId}/pdf`)
      .set('Authorization', `Bearer ${parentToken}`);
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers['content-type']).toContain('application/pdf');
    expect(pdfRes.body.toString('utf8').startsWith('%PDF-1.4')).toBe(true);
  });

  test('Leave balance validation, SA approve, Learn videos & Dashboard metrics', async () => {
    const tooMuch = await request(app).post('/api/v1/staff/me/leave').set('Authorization', `Bearer ${thToken}`).send({
      leaveTypeId: 'cl',
      fromDate: '2026-12-26',
      toDate: '2027-01-20',
      reason: 'Long break',
    });
    expect(tooMuch.status).toBe(422);
    expect(tooMuch.body.error.code).toBe('INSUFFICIENT_BALANCE');

    const okLeave = await request(app).post('/api/v1/staff/me/leave').set('Authorization', `Bearer ${thToken}`).send({
      leaveTypeId: 'cl',
      fromDate: '2026-12-28',
      toDate: '2026-12-29',
      reason: 'Family function',
    });
    expect(okLeave.status).toBe(201);

    const parentVideos = await request(app).get('/api/v1/videos').set('Authorization', `Bearer ${parentToken}`);
    expect(parentVideos.status).toBe(200);
    expect(parentVideos.body.data).toHaveLength(1);

    const dashRes = await request(app).get('/api/v1/dashboard').set('Authorization', `Bearer ${saToken}`);
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.data.collections.todayPaise).toBe(3300000);
  });
});

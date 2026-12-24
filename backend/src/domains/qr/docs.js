import { registry } from '../../shared/docs/registry.js';
import { envelope, errorResponses } from '../../shared/docs/common.js';
import { z } from '../../shared/docs/zod.js';
import { listQrQuery, qrProofIdParams, rejectQrBody, submitQrBody } from './validation.js';

registry.registerPath({
  method: 'get',
  path: '/qr-proofs',
  tags: ['QR Verification'],
  operationId: 'qr_list',
  security: [{ bearerAuth: [] }],
  summary: 'List parent UPI QR payment proofs (SA & Admin only)',
  request: { query: listQrQuery },
  responses: { 200: envelope(z.array(z.record(z.any())), 'QR proofs'), ...errorResponses([401, 403]) },
});

registry.registerPath({
  method: 'post',
  path: '/qr-proofs',
  tags: ['QR Verification'],
  operationId: 'qr_submit',
  security: [{ bearerAuth: [] }],
  summary: 'Submit parent UPI QR payment screenshot & 12-digit UTR',
  request: { body: { content: { 'application/json': { schema: submitQrBody } } } },
  responses: {
    201: envelope(z.record(z.any()), 'Proof submitted'),
    ...errorResponses([401, 403, 409, 422]),
  },
});

registry.registerPath({
  method: 'post',
  path: '/qr-proofs/{id}/verify',
  tags: ['QR Verification'],
  operationId: 'qr_verify',
  security: [{ bearerAuth: [] }],
  summary: 'Verify QR proof and settle fee via settleFee() (SA & Admin only)',
  request: { params: qrProofIdParams },
  responses: {
    200: envelope(z.record(z.any()), 'Verified & settled'),
    ...errorResponses([401, 403, 404, 409]),
  },
});

registry.registerPath({
  method: 'post',
  path: '/qr-proofs/{id}/reject',
  tags: ['QR Verification'],
  operationId: 'qr_reject',
  security: [{ bearerAuth: [] }],
  summary: 'Reject QR proof with reason (SA & Admin only)',
  request: {
    params: qrProofIdParams,
    body: { content: { 'application/json': { schema: rejectQrBody } } },
  },
  responses: {
    200: envelope(z.record(z.any()), 'Rejected'),
    ...errorResponses([401, 403, 404, 409, 422]),
  },
});

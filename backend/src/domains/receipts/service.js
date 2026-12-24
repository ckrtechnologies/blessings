import { formatINR } from '../../shared/utils/format.js';
import { Forbidden, NotFound } from '../../shared/errors/index.js';
import { receiptsRepository } from './repository.js';

function buildSimplePdfBuffer(lines) {
  const escaped = lines.map((l) => l.replace(/[()\\]/g, '\\$&'));
  const textOps = escaped.map((l, i) => `1 0 0 1 50 ${760 - i * 22} Tm (${l}) Tj`).join('\n');
  const stream = `BT\n/F1 12 Tf\n${textOps}\nET`;
  const pdf = [
    '%PDF-1.4',
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj',
    `4 0 obj << /Length ${Buffer.byteLength(stream)} >> stream\n${stream}\nendstream endobj`,
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
    'trailer << /Root 1 0 R >>',
    '%%EOF',
  ].join('\n');
  return Buffer.from(pdf, 'utf8');
}

export function createReceiptsService(repo = receiptsRepository) {
  return {
    async listReceipts(queryParams) {
      return repo.listReceipts(queryParams);
    },

    async getReceiptPdf({ id, user }) {
      const receipt = await repo.findById(id);
      if (!receipt) {
        throw new NotFound('NOT_FOUND', 'Receipt not found');
      }
      if (user.role === 'parent' && receipt.parentUserId !== user.id) {
        throw new Forbidden('FORBIDDEN', 'You can only download your own child’s receipts');
      }

      const buffer = buildSimplePdfBuffer([
        'BLESSINGS - CENTER FOR SPECIAL EDUCATION, KARNAL',
        `Receipt No: ${receipt.no}`,
        `Student: ${receipt.studentName} (${receipt.admissionNo})`,
        `Amount Paid: ${formatINR(receipt.amountPaise)}`,
        `Payment Mode: ${receipt.source} | Ref: ${receipt.ref}`,
        `Received On: ${receipt.receivedOn}`,
      ]);

      return { receipt, buffer };
    },
  };
}

export const receiptsService = createReceiptsService();

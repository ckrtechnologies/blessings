import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import PDFDocument from 'pdfkit';
import { Forbidden, NotFound } from '../../shared/errors/index.js';
import { receiptsRepository } from './repository.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOGO_PATH = path.resolve(__dirname, '../../../../prototype/shared/assets/logo-mark.png');
const HAS_LOGO = fs.existsSync(LOGO_PATH);

const SOURCE_LABELS = {
  cash: 'CASH',
  upi_qr: 'UPI QR',
  gateway: 'ONLINE',
  cheque: 'CHEQUE',
  transfer: 'BANK TRANSFER',
};

function formatRs(paise) {
  const rupees = Math.round(Number(paise || 0) / 100);
  return `Rs. ${rupees.toLocaleString('en-IN')}`;
}

function toIstIsoDate(val) {
  if (!val) return '';
  if (val instanceof Date) {
    return Number.isNaN(val.getTime()) ? '' : val.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  }
  const str = String(val);
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
  const dt = new Date(str);
  return Number.isNaN(dt.getTime()) ? '' : dt.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
}

function formatMonthLabel(monthVal) {
  const iso = toIstIsoDate(monthVal);
  if (!iso) return '-';
  const [y, m] = iso.split('-').map(Number);
  if (!y || !m) return iso;
  const dt = new Date(Date.UTC(y, m - 1, 1));
  return dt.toLocaleDateString('en-IN', { month: 'short', year: 'numeric', timeZone: 'UTC' });
}

function formatDisplayDate(val) {
  const iso = toIstIsoDate(val);
  if (!iso) return '-';
  const dt = new Date(`${iso}T12:00:00Z`);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
}

function drawReceiptHalf(doc, receipt, { x, width, pageHeight, copyLabel }) {
  const pad = 20;
  const innerX = x + pad;
  const innerW = width - pad * 2;

  // Header: Logo + Center Name
  let y = 32;
  if (HAS_LOGO) {
    doc.image(LOGO_PATH, innerX, y, { width: 42, height: 42 });
  }

  const textX = HAS_LOGO ? innerX + 52 : innerX;
  const textW = HAS_LOGO ? innerW - 52 : innerW;

  doc.fillColor('#0B4F4A').font('Helvetica-Bold').fontSize(13).text('BLESSINGS', textX, y + 2, {
    width: textW,
    align: 'center',
  });
  doc.fillColor('#334155').font('Helvetica').fontSize(8.5).text('Center for Special Education, Karnal', textX, y + 18, {
    width: textW,
    align: 'center',
  });
  doc.fillColor('#64748B').font('Helvetica').fontSize(7.5).text('Therapy · Special Education · Early Intervention', textX, y + 30, {
    width: textW,
    align: 'center',
  });

  // Double green accent line
  y = 84;
  doc.moveTo(innerX, y).lineTo(innerX + innerW, y).strokeColor('#0B4F4A').lineWidth(1.5).stroke();
  doc.moveTo(innerX, y + 3).lineTo(innerX + innerW, y + 3).strokeColor('#10B981').lineWidth(0.7).stroke();

  // Title + Copy Label
  y = 100;
  doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(12).text('FEE RECEIPT', innerX, y, {
    width: innerW,
    align: 'center',
  });
  doc.fillColor('#64748B').font('Helvetica').fontSize(8.5).text(`(${copyLabel})`, innerX, y + 15, {
    width: innerW,
    align: 'center',
  });

  // Meta details (2-column)
  y = 132;
  doc.moveTo(innerX, y).lineTo(innerX + innerW, y).strokeColor('#CBD5E1').lineWidth(0.7).stroke();
  y += 10;

  doc.fillColor('#0F172A').font('Helvetica').fontSize(9);
  doc.text(`Receipt No: `, innerX, y, { continued: true }).font('Helvetica-Bold').text(receipt.no || '-');
  doc.font('Helvetica').text(`Date: ${formatDisplayDate(receipt.receivedOn)}`, innerX, y, {
    width: innerW,
    align: 'right',
  });

  y += 16;
  doc.font('Helvetica').text('Student Name: ', innerX, y, { continued: true }).font('Helvetica-Bold').text(receipt.studentName || '-');
  doc.font('Helvetica').text(`Admission No: ${receipt.admissionNo || '-'}`, innerX, y, {
    width: innerW,
    align: 'right',
  });

  y += 16;
  const parentStr = `${receipt.parentName || '-'}${receipt.parentPhone ? ` (${receipt.parentPhone})` : ''}`;
  doc.font('Helvetica').text(`Parent: ${parentStr}`, innerX, y);
  if (receipt.hoursPerDay) {
    doc.text(`Plan: ${Number(receipt.hoursPerDay)} hrs/day`, innerX, y, {
      width: innerW,
      align: 'right',
    });
  }

  // Particulars Table
  y += 22;
  doc.rect(innerX, y, innerW, 22).fill('#E2E8F0');
  doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(8.5);
  doc.text('Particulars', innerX + 8, y + 7);
  doc.text('Details / Amount (INR)', innerX, y + 7, { width: innerW - 8, align: 'right' });

  const feeTotal = Number(receipt.feeAmountPaise ?? receipt.amountPaise ?? 0);
  const feePaid = Number(receipt.feePaidPaise ?? receipt.amountPaise ?? 0);
  const balance = Math.max(0, feeTotal - feePaid);
  const monthText = `${formatMonthLabel(receipt.month)}${receipt.prorataNote ? ` (${receipt.prorataNote})` : ''}`;

  const rows = [
    ['Fee Month', monthText],
    ['Monthly / Pro-rata Fee', formatRs(feeTotal)],
    ['Amount Paid (This Receipt)', formatRs(receipt.amountPaise)],
    ['Remaining Balance', formatRs(balance)],
    ['Payment Mode', SOURCE_LABELS[receipt.source] || String(receipt.source || '-').toUpperCase()],
    ['Reference / UTR', receipt.ref || '-'],
    ['Collected By', receipt.collectedByName || 'Front Desk'],
  ];

  y += 22;
  rows.forEach(([label, val]) => {
    const isTotal = label === 'Amount Paid (This Receipt)';
    const rowH = 22;
    if (isTotal) {
      doc.rect(innerX, y, innerW, rowH).fill('#ECFDF5');
    }
    doc
      .fillColor(isTotal ? '#064E3B' : '#334155')
      .font(isTotal ? 'Helvetica-Bold' : 'Helvetica')
      .fontSize(8.5)
      .text(label, innerX + 8, y + 7);
    doc
      .fillColor(isTotal ? '#064E3B' : '#0F172A')
      .font('Helvetica-Bold')
      .text(String(val), innerX, y + 7, { width: innerW - 8, align: 'right' });
    doc.moveTo(innerX, y + rowH).lineTo(innerX + innerW, y + rowH).strokeColor('#E2E8F0').lineWidth(0.5).stroke();
    y += rowH;
  });

  // Signatory & Footer
  const sigY = pageHeight - 78;
  doc.moveTo(innerX + innerW - 120, sigY).lineTo(innerX + innerW, sigY).strokeColor('#475569').lineWidth(0.8).stroke();
  doc.fillColor('#334155').font('Helvetica').fontSize(8).text('Authorized Signatory', innerX + innerW - 120, sigY + 5, {
    width: 120,
    align: 'center',
  });

  doc.fillColor('#64748B').font('Helvetica').fontSize(7.5).text(
    'This is a computer generated receipt.',
    innerX,
    pageHeight - 42,
    { width: innerW, align: 'center' }
  );
}

function buildBrandedReceiptPdf(receipt) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 24, pdfVersion: '1.4' });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const pageW = doc.page.width;
    const pageH = doc.page.height;
    const halfW = pageW / 2;

    // Left: Center Copy
    drawReceiptHalf(doc, receipt, { x: 0, width: halfW, pageHeight: pageH, copyLabel: 'Center Copy' });

    // Center dashed cut line
    doc
      .save()
      .moveTo(halfW, 24)
      .lineTo(halfW, pageH - 24)
      .dash(4, { space: 4 })
      .strokeColor('#64748B')
      .lineWidth(0.9)
      .stroke()
      .restore();

    // Right: Parent Copy
    drawReceiptHalf(doc, receipt, { x: halfW, width: halfW, pageHeight: pageH, copyLabel: 'Parent Copy' });

    doc.end();
  });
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

      const buffer = await buildBrandedReceiptPdf(receipt);
      return { receipt, buffer };
    },
  };
}

export const receiptsService = createReceiptsService();

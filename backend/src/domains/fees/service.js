import { withTx } from '../../shared/db/withTx.js';
import { NotFound } from '../../shared/errors/index.js';
import { enqueue } from '../../jobs/queues.js';
import { feesRepository } from './repository.js';
import { SettleFeeInputADO } from './validation.js';

function getIndianFY(dateStr) {
  const [y, m] = dateStr.split('-').map(Number);
  const startYear = m >= 4 ? y : y - 1;
  const endShort = String((startYear + 1) % 100).padStart(2, '0');
  return `${startYear}-${endShort}`;
}

export function createFeesService(repo = feesRepository, { runInTx = withTx } = {}) {
  /**
   * Single money settlement function (AGENTS.md §6).
   * Locks fee FOR UPDATE, ensures (source, ref) idempotency, inserts payment,
   * updates paid_paise & status, creates sequential FY receipt, writes audit_log.
   */
  async function settleFeeInTx(tx, rawInput) {
    const input = SettleFeeInputADO.parse(rawInput);

    const existingPayment = await repo.findPaymentBySourceRef(tx, input.source, input.ref);
    if (existingPayment) {
      const fee = await repo.lockFeeForUpdate(tx, input.feeId);
      return {
        paymentId: existingPayment.id,
        receiptNo: existingPayment.receiptNo,
        feeStatus: fee?.status || 'paid',
        balancePaise: fee ? Math.max(0, fee.amountPaise - fee.paidPaise) : 0,
        idempotentReplay: true,
      };
    }

    const fee = await repo.lockFeeForUpdate(tx, input.feeId);
    if (!fee) {
      throw new NotFound('NOT_FOUND', 'Fee record not found');
    }

    const totalFee = Number(fee.amountPaise || 0);
    const currentPaid = Number(fee.paidPaise || 0);
    const alreadyPaid = fee.status === 'paid' || currentPaid >= totalFee;
    const payment = await repo.insertPayment(tx, {
      ...input,
      excess: alreadyPaid,
    });

    const newPaid = alreadyPaid ? currentPaid : currentPaid + Number(input.amountPaise);
    const newStatus = newPaid >= totalFee ? 'paid' : 'part_paid';

    if (!alreadyPaid) {
      await repo.updateFeeSettlement(tx, fee.id, {
        paidPaise: newPaid,
        status: newStatus,
      });
    }

    const fy = getIndianFY(input.receivedOn);
    const receiptNo = await repo.nextReceiptNo(tx, fy);
    const receipt = await repo.insertReceipt(tx, {
      no: receiptNo,
      paymentId: payment.id,
      studentId: fee.studentId,
    });

    await repo.writeAuditLog(tx, {
      actorId: input.enteredBy,
      action: 'fee.settled',
      entity: 'fee',
      entityId: fee.id,
      meta: {
        source: input.source,
        amountPaise: input.amountPaise,
        receiptNo,
      },
    });

    await enqueue('receipts.pdf', 'generate', { receiptId: receipt.id });
    await enqueue('notify.push', 'payment_success', { studentId: fee.studentId, receiptNo });

    return {
      paymentId: payment.id,
      receiptId: receipt.id,
      receiptNo,
      feeStatus: alreadyPaid ? 'paid' : newStatus,
      balancePaise: Math.max(0, totalFee - newPaid),
      excess: alreadyPaid,
    };
  }

  return {
    settleFeeInTx,

    async settleFee(rawInput) {
      return runInTx((tx) => settleFeeInTx(tx, rawInput));
    },

    async listSlabs() {
      return repo.listSlabs();
    },

    async replaceSlabs({ effectiveFrom, slabs, userId }) {
      return repo.replaceSlabs({ effectiveFrom, slabs, userId });
    },

    async getStudentLedger(studentId) {
      const ledger = await repo.getStudentLedger(studentId);
      const curMonth = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }).slice(0, 7);
      const fees = (ledger.fees || []).map((f) => {
        const mIso =
          f.month instanceof Date
            ? f.month.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }).slice(0, 7)
            : String(f.month || '').slice(0, 7);
        const isUpcoming = mIso > curMonth && f.status === 'due' && Number(f.paidPaise || 0) === 0;
        return {
          ...f,
          displayStatus: isUpcoming ? 'upcoming' : f.status,
        };
      });
      const currentDue = fees
        .filter((f) => f.displayStatus !== 'upcoming')
        .reduce((s, f) => s + Number(f.amountPaise || 0), 0);
      const currentPaid = fees
        .filter((f) => f.displayStatus !== 'upcoming')
        .reduce((s, f) => s + Number(f.paidPaise || 0), 0);
      return {
        ...ledger,
        fees,
        balancePaise: Math.max(0, currentDue - currentPaid),
      };
    },

    async listDues(filter) {
      return repo.listDues(filter);
    },

    async lockFee(feeId) {
      return repo.lockFeeForUpdate(null, feeId);
    },

    async markAwaitingVerification(tx, feeId) {
      return repo.setFeeStatus(tx, feeId, 'awaiting_verification');
    },

    async revertFeeDueStatus(tx, feeId, dueOn) {
      const isPastDue = String(dueOn).slice(0, 10) < new Date().toISOString().slice(0, 10);
      return repo.setFeeStatus(tx, feeId, isPastDue ? 'overdue' : 'due');
    },

    async sendReminder(feeId) {
      const fee = await repo.lockFeeForUpdate(null, feeId);
      if (!fee) throw new NotFound('NOT_FOUND', 'Fee record not found');
      await enqueue('notify.push', 'fee_reminder', { feeId: fee.id, studentId: fee.studentId });
      return { queued: true, feeId: fee.id };
    },
  };
}

export const feesService = createFeesService();

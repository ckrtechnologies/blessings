import { withTx } from '../../shared/db/withTx.js';
import { Conflict, NotFound } from '../../shared/errors/index.js';
import { feesService as defaultFeesService } from '../fees/service.js';
import { qrRepository } from './repository.js';
import { CreateQrProofADO } from './validation.js';

export function createQrService(
  repo = qrRepository,
  { feesService = defaultFeesService, runInTx = withTx } = {}
) {
  return {
    async listProofs(status) {
      return repo.listProofs(status);
    },

    async submitProof({ input, user }) {
      const existingUtr = await repo.findByUtr(input.utr);
      if (existingUtr) {
        throw new Conflict('UTR_USED', 'This 12-digit UTR has already been submitted');
      }

      const ado = CreateQrProofADO.parse({
        fee_id: input.feeId,
        utr: input.utr,
        amount_paise: input.amountPaise,
        paid_on: input.paidOn,
        upi_app: input.upiApp ?? null,
        file_id: input.fileId,
        status: 'pending',
        uploaded_by: user.id,
      });

      return runInTx(async (tx) => {
        try {
          const proof = await repo.insertProof(tx, ado);
          await feesService.markAwaitingVerification(tx, input.feeId);
          return proof;
        } catch (err) {
          if (err?.code === '23505') {
            throw new Conflict('UTR_USED', 'UTR or pending proof already exists for this fee');
          }
          throw err;
        }
      });
    },

    async verifyProof({ id, user }) {
      return runInTx(async (tx) => {
        const proof = await repo.findById(id, tx);
        if (!proof) {
          throw new NotFound('NOT_FOUND', 'QR proof not found');
        }
        if (proof.status !== 'pending') {
          throw new Conflict('ALREADY_DECIDED', `QR proof is already ${proof.status}`);
        }

        await repo.markDecided(tx, id, { status: 'verified', decidedBy: user.id });

        const settlement = await feesService.settleFeeInTx(tx, {
          feeId: proof.feeId,
          source: 'upi_qr',
          ref: proof.utr,
          amountPaise: Number(proof.amountPaise),
          receivedOn: String(proof.paidOn).slice(0, 10),
          enteredBy: user.id,
          collectedBy: user.id,
          qrProofId: proof.id,
        });

        return {
          proofId: proof.id,
          status: 'verified',
          ...settlement,
        };
      });
    },

    async rejectProof({ id, reason, user }) {
      return runInTx(async (tx) => {
        const proof = await repo.findById(id, tx);
        if (!proof) {
          throw new NotFound('NOT_FOUND', 'QR proof not found');
        }
        if (proof.status !== 'pending') {
          throw new Conflict('ALREADY_DECIDED', `QR proof is already ${proof.status}`);
        }

        const updated = await repo.markDecided(tx, id, {
          status: 'rejected',
          reason,
          decidedBy: user.id,
        });
        await feesService.revertFeeDueStatus(tx, proof.feeId, proof.dueOn);
        return updated;
      });
    },
  };
}

export const qrService = createQrService();

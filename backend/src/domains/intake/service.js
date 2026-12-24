import { withTx } from '../../shared/db/withTx.js';
import { Conflict, Forbidden, NotFound } from '../../shared/errors/index.js';
import { randomUuid, sha256 } from '../../shared/utils/crypto.js';
import { enquiriesRepository } from '../enquiries/repository.js';
import { intakeRepository } from './repository.js';
import { CreateConsentADO, UpsertIntakeADO } from './validation.js';

const LINK_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function createIntakeService(
  repo = intakeRepository,
  enquiriesRepo = enquiriesRepository,
  { runInTx = withTx } = {}
) {
  async function saveIntakeTx(tx, { enquiryId, studentId = null, input, method, userId, ip }) {
    if (!input.declaration?.accepted) {
      throw new Conflict('CONSENT_REQUIRED', 'Parent declaration consent is required');
    }

    const consentADO = CreateConsentADO.parse({
      given_by_name: input.declaration.name,
      method,
      text_version: input.declaration.textVersion || 'v1',
      given_at: new Date(),
      ip: ip || null,
      recorded_by: userId || null,
    });
    const consent = await repo.insertConsent(tx, consentADO);

    const intakeADO = UpsertIntakeADO.parse({
      enquiry_id: enquiryId,
      student_id: studentId,
      consent_id: consent.id,
      child_name: input.child.name,
      child_age: input.child.age ?? null,
      gender: input.child.gender ?? null,
      place: input.child.place ?? null,
      weight_kg: input.child.weightKg ?? null,
      height_cm: input.child.heightCm ?? null,
      diagnosis: input.child.diagnosis ?? null,
      child_aadhaar_last4: input.child.aadhaarLast4 ?? null,
      issues: input.issues || [],
      food_allergy_details: input.foodAllergyDetails ?? null,
      medicines: input.medicines ?? null,
      father: input.father ?? null,
      mother: input.mother ?? null,
      report_file_id: input.reportFileId ?? null,
      method,
      filled_by: userId || null,
    });

    const saved = await repo.upsertIntake(tx, intakeADO);
    if (enquiryId) {
      await enquiriesRepo.setIntakeStatus(tx, enquiryId, method === 'link' ? 'filled_link' : 'filled_paper');
    }
    return saved;
  }

  return {
    saveIntakeTx,

    async sendIntakeLink({ enquiryId, user }) {
      const enquiry = await enquiriesRepo.findById(enquiryId);
      if (!enquiry) {
        throw new NotFound('NOT_FOUND', 'Enquiry not found');
      }

      const rawToken = `${randomUuid()}-${randomUuid()}`;
      const expiresAt = new Date(Date.now() + LINK_TTL_MS);

      return runInTx(async (tx) => {
        await repo.createIntakeLink(tx, {
          enquiryId,
          tokenHash: sha256(rawToken),
          expiresAt,
          sentBy: user.id,
        });
        await enquiriesRepo.setIntakeStatus(tx, enquiryId, 'link_sent');
        return {
          sentTo: enquiry.mobile,
          expiresAt: expiresAt.toISOString(),
          token: rawToken,
        };
      });
    },

    async getPublicLink(rawToken) {
      const link = await repo.findValidLinkByHash(sha256(rawToken));
      if (!link) {
        throw new NotFound('NOT_FOUND', 'Intake link not found');
      }
      if (link.used_at || link.usedAt) {
        throw new Conflict('LINK_USED', 'This intake questionnaire has already been submitted');
      }
      if (new Date(link.expires_at || link.expiresAt) < new Date()) {
        throw new Conflict('LINK_EXPIRED', 'This intake link has expired');
      }
      return {
        enquiryId: link.enquiryId || link.enquiry_id,
        childName: link.childName || link.child_name,
        childAge: link.childAge || link.child_age,
        parentName: link.parentName || link.parent_name,
      };
    },

    async submitPublicLink({ rawToken, input, ip }) {
      const link = await repo.findValidLinkByHash(sha256(rawToken));
      if (!link) {
        throw new NotFound('NOT_FOUND', 'Intake link not found');
      }
      if (link.used_at || link.usedAt) {
        throw new Conflict('LINK_USED', 'This intake questionnaire has already been submitted');
      }
      if (new Date(link.expires_at || link.expiresAt) < new Date()) {
        throw new Conflict('LINK_EXPIRED', 'This intake link has expired');
      }

      return runInTx(async (tx) => {
        const saved = await saveIntakeTx(tx, {
          enquiryId: link.enquiryId || link.enquiry_id,
          input,
          method: 'link',
          userId: null,
          ip,
        });
        await repo.markLinkUsed(tx, link.id);
        return saved;
      });
    },

    async submitPaperIntake({ enquiryId, input, user, ip }) {
      const enquiry = await enquiriesRepo.findById(enquiryId);
      if (!enquiry) {
        throw new NotFound('NOT_FOUND', 'Enquiry not found');
      }

      const existing = await repo.findIntakeByEnquiryId(enquiryId);
      if (existing && user.role === 'front_desk') {
        throw new Conflict('ALREADY_FILLED', 'Intake questionnaire has already been recorded');
      }

      return runInTx((tx) =>
        saveIntakeTx(tx, {
          enquiryId,
          input,
          method: 'paper',
          userId: user.id,
          ip,
        })
      );
    },

    async getEnquiryIntake({ enquiryId, user, ip }) {
      if (user.role === 'admin' && user.adminAccess !== 'full') {
        throw new Forbidden('FORBIDDEN', 'Health intake access requires full admin scope');
      }

      const intake = await repo.findIntakeByEnquiryId(enquiryId);
      if (!intake) {
        throw new NotFound('NOT_FOUND', 'Intake questionnaire not found');
      }

      await repo.writeAuditLog(null, {
        actorId: user.id,
        action: 'health.read',
        entity: 'intake',
        entityId: intake.id,
        ip,
      });

      return intake;
    },
  };
}

export const intakeService = createIntakeService();

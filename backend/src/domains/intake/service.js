import fs from 'node:fs/promises';
import path from 'node:path';
import { storageConfig } from '../../config/secrets.js';
import { withTx } from '../../shared/db/withTx.js';
import { BadRequest, Conflict, Forbidden, NotFound } from '../../shared/errors/index.js';
import { randomUuid, sha256 } from '../../shared/utils/crypto.js';
import { enquiriesRepository } from '../enquiries/repository.js';
import { studentsRepository } from '../students/repository.js';
import { intakeRepository } from './repository.js';
import { CreateConsentADO, UpsertIntakeADO } from './validation.js';

const LINK_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function parseConsentTimestamp(dateStr, timeStr) {
  if (!dateStr) return new Date();
  let hhmm = '11:00';
  if (timeStr) {
    const m12 = /^(\d{1,2}):(\d{2})\s*(am|pm)$/i.exec(String(timeStr).trim());
    const m24 = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(String(timeStr).trim());
    if (m12) {
      let h = Number(m12[1]);
      if (m12[3].toLowerCase() === 'pm' && h !== 12) h += 12;
      if (m12[3].toLowerCase() === 'am' && h === 12) h = 0;
      hhmm = `${String(h).padStart(2, '0')}:${m12[2]}`;
    } else if (m24) {
      hhmm = `${String(Number(m24[1])).padStart(2, '0')}:${m24[2]}`;
    }
  }
  const dt = new Date(`${dateStr}T${hhmm}:00+05:30`);
  return Number.isNaN(dt.getTime()) ? new Date() : dt;
}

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
      given_at: parseConsentTimestamp(input.declaration.date, input.declaration.time),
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
      report_url: input.reportUrl ?? null,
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

    async uploadReport({ enquiryId, fileName, dataUrl }) {
      const enquiry = await enquiriesRepo.findById(enquiryId);
      const student = !enquiry ? await studentsRepository.findById(enquiryId) : null;
      if (!enquiry && !student) {
        throw new NotFound('NOT_FOUND', 'Enquiry or student not found');
      }
      const match = /^data:(application\/pdf|image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
      if (!match) {
        throw new BadRequest('INVALID_FILE', 'Only PDF, PNG, JPEG, or WEBP files are supported');
      }
      const mime = match[1];
      const buf = Buffer.from(match[2], 'base64');
      if (buf.length > 10 * 1024 * 1024) {
        throw new BadRequest('FILE_TOO_LARGE', 'Report file must be 10 MB or smaller');
      }
      const ext = mime === 'application/pdf' ? 'pdf' : mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
      const folderKey = String(enquiry?.code || enquiry?.id || student?.admissionNo || student?.id).replace(/[^a-zA-Z0-9_-]/g, '');
      const baseName = path.basename(fileName, path.extname(fileName)).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60) || 'report';
      const finalName = `${Date.now()}-${baseName}.${ext}`;
      const targetDir = path.resolve(process.cwd(), storageConfig.publicDir, 'intake-reports', folderKey);
      await fs.mkdir(targetDir, { recursive: true });
      await fs.writeFile(path.join(targetDir, finalName), buf);
      return {
        url: `/cdn/intake-reports/${folderKey}/${finalName}`,
        fileName: `${baseName}.${ext}`,
        sizeBytes: buf.length,
      };
    },
  };
}

export const intakeService = createIntakeService();

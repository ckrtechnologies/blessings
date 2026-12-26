import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import bcrypt from 'bcrypt';
import { storageConfig } from '../../config/secrets.js';
import { withTx } from '../../shared/db/withTx.js';
import { BadRequest, Conflict, Forbidden, NotFound } from '../../shared/errors/index.js';
import { parsePagination } from '../../shared/http/paginate.js';
import { todayIST } from '../../shared/utils/dates.js';
import { enquiriesRepository } from '../enquiries/repository.js';
import { intakeService } from '../intake/service.js';
import { studentsRepository } from './repository.js';
import { CreateEnrolmentADO, CreateStudentADO, UpdateStudentADO } from './validation.js';

export function createStudentsService(
  repo = studentsRepository,
  { enquiriesRepo = enquiriesRepository, saveIntakeTx = intakeService.saveIntakeTx, runInTx = withTx } = {}
) {
  return {
    async search(q) {
      return repo.search(q);
    },

    async listStudents(queryParams) {
      const { limit, offset, toMeta } = parsePagination(queryParams);
      const { items, total } = await repo.listStudents({
        q: queryParams.q,
        status: queryParams.status,
        therapistId: queryParams.therapistId,
        limit,
        offset,
      });
      return { items, meta: toMeta(total) };
    },

    async getStudentDetail({ id, view, user, ip }) {
      const student = await repo.findById(id);
      if (!student) {
        throw new NotFound('NOT_FOUND', 'Student not found');
      }

      if (user.role === 'parent' && student.parentUserId !== user.id) {
        throw new Forbidden('FORBIDDEN', 'You can only view your own child');
      }

      const enrolments = await repo.getEnrolments(id);

      const base360 = {
        id: student.id,
        admissionNo: student.admissionNo,
        name: student.name,
        dob: student.dob,
        gender: student.gender,
        address: student.address,
        avatarUrl: student.avatarUrl,
        status: student.status,
        joinedOn: student.joinedOn,
        hoursPerDay: Number(student.hoursPerDay),
        parent: {
          name: student.parentName,
          mobile: student.parentMobile,
          relation: student.parentRelation,
        },
        enrolments,
      };

      // Front desk NEVER receives fee/discount or health intake fields
      if (user.role === 'front_desk' || view === '360') {
        return base360;
      }

      const fullView = {
        ...base360,
        plan: {
          hoursPerDay: Number(student.hoursPerDay),
          discountPaise: Number(student.discountPaise || 0),
        },
      };

      if (
        user.role === 'super_admin' ||
        user.role === 'parent' ||
        (user.role === 'admin' && user.adminAccess === 'full')
      ) {
        const intake = await repo.getIntakeByStudentOrEnquiry(id, student.enquiryId);
        if (intake) {
          await repo.writeAuditLog(null, {
            actorId: user.id,
            action: 'health.read',
            entity: 'student',
            entityId: id,
            ip,
          });
        }
        fullView.intake = intake;
      }

      return fullView;
    },

    async admitStudent({ input, user, ip }) {
      if (input.intake && !input.intake.declaration?.accepted) {
        throw new Conflict('CONSENT_REQUIRED', 'Parent declaration consent is required');
      }

      const joinedOn = input.plan.joinedOn || todayIST();
      const year = Number(joinedOn.slice(0, 4));
      const tempPassword = `Bls@${crypto.randomBytes(4).toString('hex').toUpperCase().slice(0, 6)}`;
      const tempPasswordHash = await bcrypt.hash(tempPassword, 10);

      return runInTx(async (tx) => {
        const existingParent = await repo.findParentByMobile(tx, input.login.mobile);
        if (existingParent) {
          throw new Conflict('PARENT_HAS_CHILD', 'This mobile number is already registered to another student');
        }

        const parentUser = await repo.createParentUser(tx, {
          name: input.login.name || `${input.child.name} (${input.login.relation})`,
          mobile: input.login.mobile,
          email: input.login.email ?? null,
          passwordHash: tempPasswordHash,
          createdBy: user.id,
        });

        const admissionNo = await repo.nextAdmissionNo(tx, year);
        const studentADO = CreateStudentADO.parse({
          admission_no: admissionNo,
          name: input.child.name,
          dob: input.child.dob,
          gender: input.child.gender,
          address: input.child.address ?? null,
          parent_user_id: parentUser.id,
          parent_relation: input.login.relation,
          hours_per_day: input.plan.hoursPerDay,
          discount_paise: input.plan.discountPaise,
          joined_on: joinedOn,
          enquiry_id: input.fromEnquiryId ?? null,
          created_by: user.id,
        });

        const student = await repo.insertStudent(tx, studentADO);

        if (repo.upsertInitialFeeInvoice) {
          await repo.upsertInitialFeeInvoice(tx, {
            studentId: student.id,
            hoursPerDay: input.plan.hoursPerDay,
            discountPaise: input.plan.discountPaise,
            joinedOn,
          });
        }

        if (input.enrolments.length > 0) {
          const enrolmentADOs = input.enrolments.map((e) =>
            CreateEnrolmentADO.parse({
              student_id: student.id,
              therapy_type_id: e.therapyTypeId,
              therapist_id: e.therapistId,
            })
          );
          await repo.replaceEnrolments(tx, student.id, enrolmentADOs);
        }

        if (input.intake) {
          await saveIntakeTx(tx, {
            enquiryId: input.fromEnquiryId ?? null,
            studentId: student.id,
            input: input.intake,
            method: 'paper',
            userId: user.id,
            ip,
          });
        } else if (input.fromEnquiryId) {
          await repo.linkIntakeToStudent(tx, input.fromEnquiryId, student.id);
        }

        if (input.fromEnquiryId) {
          await enquiriesRepo.markConverted(tx, input.fromEnquiryId, student.id);
        }

        return {
          id: student.id,
          admissionNo: student.admissionNo,
          parentUserId: parentUser.id,
          tempPasswordSent: true,
          tempPassword,
        };
      });
    },

    async updateStudent({ id, input, user, ip }) {
      const existing = await repo.findById(id);
      if (!existing) {
        throw new NotFound('NOT_FOUND', 'Student not found');
      }

      let avatarUrl = input.avatarUrl !== undefined ? input.avatarUrl : null;
      if (avatarUrl && String(avatarUrl).startsWith('data:')) {
        const match = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(avatarUrl);
        if (!match) {
          throw new BadRequest('INVALID_IMAGE', 'Only JPG, PNG, or WebP images are supported');
        }
        const buf = Buffer.from(match[2], 'base64');
        if (buf.length > 2 * 1024 * 1024) {
          throw new BadRequest('IMAGE_TOO_LARGE', 'Photo must be 2 MB or smaller');
        }
        const ext = match[1] === 'image/png' ? 'png' : match[1] === 'image/webp' ? 'webp' : 'jpg';
        const avatarsDir = path.resolve(process.cwd(), storageConfig.publicDir, 'avatars');
        await fs.mkdir(avatarsDir, { recursive: true });
        const filename = `student-${id}-${Date.now()}.${ext}`;
        await fs.writeFile(path.join(avatarsDir, filename), buf);
        avatarUrl = `/cdn/avatars/${filename}`;
      }

      const ado = UpdateStudentADO.parse({
        name: input.name ?? null,
        dob: input.dob ?? null,
        gender: input.gender ?? null,
        address: input.address ?? null,
        hours_per_day: input.hoursPerDay ?? null,
        discount_paise: input.discountPaise ?? null,
        status: input.status ?? null,
        avatar_url: avatarUrl,
        parent_relation: input.parentRelation ?? null,
        joined_on: input.joinedOn ?? null,
      });

      const updated = await runInTx(async (tx) => {
        const st = await repo.updateStudent(id, ado, tx);
        if (input.parentEmail !== undefined && existing.parentUserId) {
          await repo.updateParentEmail(tx, existing.parentUserId, input.parentEmail);
        }
        if (input.parentMobile && existing.parentUserId && input.parentMobile !== existing.parentMobile) {
          const taken = await repo.findParentByMobile(tx, input.parentMobile);
          if (taken && taken.id !== existing.parentUserId) {
            throw new Conflict('PARENT_EXISTS', 'This mobile number is already registered to another parent');
          }
          await repo.updateParentMobile(tx, existing.parentUserId, input.parentMobile);
        }
        if (input.intake) {
          await repo.upsertStudentIntake(tx, {
            studentId: id,
            enquiryId: existing.enquiryId,
            intake: input.intake,
            childName: input.name || existing.name,
            dob: input.dob || existing.dob,
            gender: input.gender || existing.gender,
            userId: user.id,
            ip,
          });
        }
        const existingJoined = existing.joinedOn instanceof Date
          ? existing.joinedOn.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
          : String(existing.joinedOn || '').slice(0, 10);
        if (repo.recalcUnpaidInitialFee && input.joinedOn && input.joinedOn !== existingJoined) {
          await repo.recalcUnpaidInitialFee(tx, {
            studentId: id,
            hoursPerDay: input.hoursPerDay ?? Number(existing.hoursPerDay || 1),
            discountPaise: input.discountPaise ?? Number(existing.discountPaise || 0),
            joinedOn: input.joinedOn,
          });
        }
        if (repo.syncUpcomingFeeInvoices && (input.hoursPerDay !== undefined || input.discountPaise !== undefined)) {
          await repo.syncUpcomingFeeInvoices(tx, {
            studentId: id,
            hoursPerDay: input.hoursPerDay ?? Number(existing.hoursPerDay || 1),
            discountPaise: input.discountPaise ?? Number(existing.discountPaise || 0),
          });
        }
        if (input.status === 'inactive' && repo.deleteUnpaidFutureFees) {
          await repo.deleteUnpaidFutureFees(tx, id);
        }
        return st;
      });

      if (input.status || input.discountPaise !== undefined) {
        await repo.writeAuditLog(null, {
          actorId: user.id,
          action: 'student.update',
          entity: 'student',
          entityId: id,
          meta: input,
          ip,
        });
      }

      return updated;
    },

    async replaceEnrolments({ studentId, items }) {
      const student = await repo.findById(studentId);
      if (!student) {
        throw new NotFound('NOT_FOUND', 'Student not found');
      }
      const ados = items.map((e) =>
        CreateEnrolmentADO.parse({
          student_id: studentId,
          therapy_type_id: e.therapyTypeId,
          therapist_id: e.therapistId,
        })
      );
      return repo.replaceEnrolments(null, studentId, ados);
    },

    async deleteStudent({ id, force = false, user, ip }) {
      const existing = await repo.findById(id);
      if (!existing) {
        throw new NotFound('NOT_FOUND', 'Student not found');
      }
      await runInTx(async (tx) => {
        const hasMoney = await repo.hasStudentPaymentsOrReceipts(tx, id);
        if (hasMoney && !(force && ['super_admin', 'admin'].includes(user.role))) {
          throw new Conflict(
            'STUDENT_HAS_PAYMENTS',
            'This student has recorded payments. Set status to Discharged or confirm permanent deletion as Super Admin.'
          );
        }
        await repo.deleteStudentCascade(tx, id);
        await repo.writeAuditLog(tx, {
          actorId: user.id,
          action: 'student.delete',
          entity: 'student',
          entityId: id,
          meta: { admissionNo: existing.admissionNo, name: existing.name, force: !!force },
          ip,
        });
      });
      return { deleted: true, id };
    },
  };
}

export const studentsService = createStudentsService();

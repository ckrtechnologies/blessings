import bcrypt from 'bcrypt';
import { withTx } from '../../shared/db/withTx.js';
import { Conflict, Forbidden, NotFound } from '../../shared/errors/index.js';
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
      const tempPasswordHash = await bcrypt.hash('Blessings@123', 10);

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
        };
      });
    },

    async updateStudent({ id, input, user, ip }) {
      const ado = UpdateStudentADO.parse({
        name: input.name ?? null,
        address: input.address ?? null,
        hours_per_day: input.hoursPerDay ?? null,
        discount_paise: input.discountPaise ?? null,
        status: input.status ?? null,
      });

      const updated = await repo.updateStudent(id, ado);
      if (!updated) {
        throw new NotFound('NOT_FOUND', 'Student not found');
      }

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
  };
}

export const studentsService = createStudentsService();

import { withTx } from '../../shared/db/withTx.js';
import { Conflict, NotFound } from '../../shared/errors/index.js';
import { parsePagination } from '../../shared/http/paginate.js';
import { appointmentsService } from '../appointments/service.js';
import { enquiriesRepository } from './repository.js';
import { CreateEnquiryADO, UpdateEnquiryADO } from './validation.js';

export function createEnquiriesService(
  repo = enquiriesRepository,
  { bookAppointmentInTx = appointmentsService.bookAppointmentInTx.bind(appointmentsService), runInTx = withTx } = {}
) {
  return {
    async listEnquiries(queryParams) {
      const { limit, offset, toMeta } = parsePagination(queryParams);
      const { items, total } = await repo.listEnquiries({
        status: queryParams.status,
        q: queryParams.q,
        limit,
        offset,
      });
      return { items, meta: toMeta(total) };
    },

    async getById(id) {
      const enquiry = await repo.findById(id);
      if (!enquiry) {
        throw new NotFound('NOT_FOUND', 'Enquiry not found');
      }
      return enquiry;
    },

    async createEnquiry({ input, user }) {
      const existingOpen = await repo.findOpenByMobile(input.mobile);
      const initialStatus = input.appointment ? 'appointment_booked' : 'new';

      const ado = CreateEnquiryADO.parse({
        child_name: input.childName,
        child_age: input.childAge,
        parent_name: input.parentName,
        mobile: input.mobile,
        concern: input.concern,
        source: user.role === 'guest' ? 'guest_app' : input.source,
        notes: input.notes ?? null,
        status: initialStatus,
        follow_up_on: input.followUpOn ?? null,
        logged_by: user.role === 'guest' ? null : user.id,
      });

      const run = async (tx) => {
        const created = await repo.insertEnquiry(tx, ado);
        if (input.notes && input.notes.trim()) {
          await repo.insertInteraction(
            {
              enquiryId: created.id,
              channel: ado.source || 'Walk-in',
              note: input.notes.trim(),
              loggedBy: user.role === 'guest' ? null : user.id,
            },
            tx
          );
        }
        let appointment = null;
        if (input.appointment && bookAppointmentInTx) {
          appointment = await bookAppointmentInTx(tx, {
            kind: 'opd',
            enquiryId: created.id,
            startsAt: input.appointment.startsAt,
            bookedBy: user.role === 'guest' ? null : user.id,
          });
        }
        return {
          ...created,
          appointment,
          duplicateOf: existingOpen || null,
        };
      };

      return input.appointment ? runInTx(run) : run(null);
    },

    async updateEnquiry(id, input) {
      const ado = UpdateEnquiryADO.parse({
        status: input.status ?? null,
        follow_up_on: input.followUpOn ?? null,
        notes: input.notes ?? null,
      });
      const updated = await repo.updateEnquiry(id, ado);
      if (!updated) {
        throw new NotFound('NOT_FOUND', 'Enquiry not found');
      }
      return updated;
    },

    async listInteractions(enquiryId) {
      const enquiry = await repo.findById(enquiryId);
      if (!enquiry) {
        throw new NotFound('NOT_FOUND', 'Enquiry not found');
      }
      return repo.listInteractions(enquiryId);
    },

    async addInteraction({ enquiryId, input, user }) {
      const enquiry = await repo.findById(enquiryId);
      if (!enquiry) {
        throw new NotFound('NOT_FOUND', 'Enquiry not found');
      }
      const created = await repo.insertInteraction({
        enquiryId,
        channel: input.channel,
        note: input.note,
        loggedBy: user.id,
      });
      return {
        ...created,
        loggedByName: user.name || 'Staff',
      };
    },

    async deleteEnquiry(enquiryId) {
      const enquiry = await repo.findById(enquiryId);
      if (!enquiry) {
        throw new NotFound('NOT_FOUND', 'Enquiry not found');
      }
      if (enquiry.studentId || enquiry.status === 'converted') {
        throw new Conflict('ALREADY_CONVERTED', 'Cannot delete an enquiry that has already been admitted as a student');
      }
      await repo.deleteEnquiry(enquiryId);
      return { deleted: true, id: enquiryId };
    },
  };
}

export const enquiriesService = createEnquiriesService();

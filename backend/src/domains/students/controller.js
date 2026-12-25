import { respond } from '../../shared/http/respond.js';
import { studentsService } from './service.js';

export function createStudentsController(service = studentsService) {
  return {
    async search(req, res) {
      return respond.ok(res, await service.search(req.validated.query.q));
    },

    async list(req, res) {
      const { items, meta } = await service.listStudents(req.validated.query);
      return respond.ok(res, items, meta);
    },

    async getOne(req, res) {
      const detail = await service.getStudentDetail({
        id: req.validated.params.id,
        view: req.validated.query.view,
        user: req.user,
        ip: req.ip,
      });
      return respond.ok(res, detail);
    },

    async admit(req, res) {
      const input =
        req.user?.role === 'front_desk'
          ? { ...req.validated.body, discountPaise: 0 }
          : req.validated.body;
      const created = await service.admitStudent({
        input,
        user: req.user,
        ip: req.ip,
      });
      return respond.created(res, created);
    },

    async update(req, res) {
      const updated = await service.updateStudent({
        id: req.validated.params.id,
        input: req.validated.body,
        user: req.user,
        ip: req.ip,
      });
      return respond.ok(res, updated);
    },

    async replaceEnrolments(req, res) {
      const enrolments = await service.replaceEnrolments({
        studentId: req.validated.params.id,
        items: req.validated.body,
      });
      return respond.ok(res, enrolments);
    },
  };
}

export const studentsController = createStudentsController();

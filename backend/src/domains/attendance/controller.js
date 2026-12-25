import { respond } from '../../shared/http/respond.js';
import { attendanceService } from './service.js';

export function createAttendanceController(service = attendanceService) {
  return {
    async therapistToday(req, res) {
      return respond.ok(res, await service.getTherapistToday(req.user.id));
    },

    async therapistStudents(req, res) {
      return respond.ok(res, await service.getTherapistStudents(req.user.id));
    },

    async therapistStudentDetail(req, res) {
      return respond.ok(
        res,
        await service.getTherapistStudentDetail({
          therapistId: req.user.id,
          studentId: req.validated.params.id,
          ip: req.ip,
        })
      );
    },

    async markSession(req, res) {
      const saved = await service.markSession({
        input: req.validated.body,
        user: req.user,
      });
      return respond.created(res, saved);
    },

    async updateSession(req, res) {
      const updated = await service.updateSession({
        id: req.validated.params.id,
        input: req.validated.body,
        user: req.user,
        ip: req.ip,
      });
      return respond.ok(res, updated);
    },

    async therapistLog(req, res) {
      return respond.ok(res, await service.getTherapistMonthLog(req.user.id, req.validated.query.month));
    },

    async reportAttendance(req, res) {
      return respond.ok(res, await service.getAttendanceReport(req.validated.query.month));
    },

    async studentAttendance(req, res) {
      return respond.ok(res, await service.getStudentAttendance(req.validated.params.id));
    },

    async listAll(req, res) {
      return respond.ok(res, await service.listAllAttendance(req.query || {}));
    },
  };
}

export const attendanceController = createAttendanceController();

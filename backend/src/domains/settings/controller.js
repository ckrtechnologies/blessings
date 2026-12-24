import { respond } from '../../shared/http/respond.js';
import { settingsService } from './service.js';

export function createSettingsController(service = settingsService) {
  return {
    async getSettings(_req, res) {
      return respond.ok(res, await service.getSettings());
    },

    async updateSettings(req, res) {
      return respond.ok(res, await service.updateSettings(req.validated.body, req.user.id));
    },

    async getAvailability(_req, res) {
      return respond.ok(res, await service.getAvailability());
    },

    async updateAvailability(req, res) {
      return respond.ok(res, await service.updateAvailability(req.validated.body));
    },

    async listHolidays(_req, res) {
      return respond.ok(res, await service.listHolidays());
    },

    async createHoliday(req, res) {
      return respond.created(res, await service.createHoliday(req.validated.body));
    },

    async deleteHoliday(req, res) {
      return respond.ok(res, await service.deleteHoliday(req.validated.params.id));
    },

    async listRooms(_req, res) {
      return respond.ok(res, await service.listRooms());
    },

    async createRoom(req, res) {
      return respond.created(res, await service.createRoom(req.validated.body));
    },

    async updateRoom(req, res) {
      return respond.ok(res, await service.updateRoom(req.validated.params.id, req.validated.body));
    },

    async listTherapyTypes(_req, res) {
      return respond.ok(res, await service.listTherapyTypes());
    },

    async createTherapyType(req, res) {
      return respond.created(res, await service.createTherapyType(req.validated.body));
    },

    async updateTherapyType(req, res) {
      return respond.ok(
        res,
        await service.updateTherapyType(req.validated.params.id, req.validated.body)
      );
    },
  };
}

export const settingsController = createSettingsController();

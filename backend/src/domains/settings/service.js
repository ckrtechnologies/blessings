import { generateTimeSlots } from '../../shared/utils/pricing.js';
import { NotFound } from '../../shared/errors/index.js';
import { settingsRepository } from './repository.js';
import {
  AvailabilitySlotADO,
  CreateHolidayADO,
  CreateRoomADO,
  CreateTherapyTypeADO,
  UpdateRoomADO,
  UpdateTherapyTypeADO,
} from './validation.js';

export function createSettingsService(repo = settingsRepository) {
  return {
    async getSettings() {
      const rows = await repo.getSettings();
      const map = {};
      for (const row of rows) {
        map[row.key] = row.value;
      }
      return {
        settings: map,
        operatingWindow: {
          start: '09:00',
          end: '18:00',
          slotOptions: generateTimeSlots('09:00', '18:00', 30),
        },
      };
    },

    async updateSettings(payload, userId) {
      const updated = {};
      for (const [key, value] of Object.entries(payload)) {
        if (value !== undefined) {
          const row = await repo.upsertSetting(key, value, userId);
          updated[row.key] = row.value;
        }
      }
      return updated;
    },

    async getAvailability() {
      const rows = await repo.getAvailability();
      const grouped = {
        opd: { weekdays: [], slots: [] },
        ptm: { weekdays: [], slots: [] },
      };

      for (const row of rows) {
        const bucket = grouped[row.kind];
        if (!bucket) continue;
        if (!bucket.weekdays.includes(row.weekday)) {
          bucket.weekdays.push(row.weekday);
        }
        const hhmm = String(row.startAt).slice(0, 5);
        if (!bucket.slots.includes(hhmm)) {
          bucket.slots.push(hhmm);
        }
      }

      grouped.opd.weekdays.sort((a, b) => a - b);
      grouped.opd.slots.sort();
      grouped.ptm.weekdays.sort((a, b) => a - b);
      grouped.ptm.slots.sort();

      return grouped;
    },

    async updateAvailability({ kind, weekdays, slots }) {
      const slotADOs = [];
      for (const weekday of weekdays) {
        for (const startAt of slots) {
          slotADOs.push(AvailabilitySlotADO.parse({ kind, weekday, start_at: startAt }));
        }
      }
      await repo.replaceAvailability(kind, slotADOs);
      return this.getAvailability();
    },

    async listHolidays() {
      return repo.listHolidays();
    },

    async createHoliday(input) {
      const ado = CreateHolidayADO.parse({
        name: input.name,
        holiday_date: input.holidayDate,
        category: input.category,
        applies_to: input.appliesTo,
        note: input.note ?? null,
      });
      return repo.createHoliday(ado);
    },

    async deleteHoliday(id) {
      const deleted = await repo.deleteHoliday(id);
      if (!deleted) {
        throw new NotFound('NOT_FOUND', 'Holiday not found');
      }
      return { deleted: true, id: deleted.id };
    },

    async listRooms() {
      return repo.listRooms();
    },

    async createRoom(input) {
      const ado = CreateRoomADO.parse({
        name: input.name,
        floor: input.floor,
        room_type: input.roomType,
        capacity: input.capacity,
      });
      return repo.createRoom(ado);
    },

    async updateRoom(id, input) {
      const ado = UpdateRoomADO.parse({
        name: input.name,
        floor: input.floor,
        room_type: input.roomType,
        capacity: input.capacity,
        active: input.active,
      });
      const updated = await repo.updateRoom(id, ado);
      if (!updated) {
        throw new NotFound('NOT_FOUND', 'Room not found');
      }
      return updated;
    },

    async listTherapyTypes() {
      return repo.listTherapyTypes();
    },

    async createTherapyType(input) {
      const ado = CreateTherapyTypeADO.parse({
        name: input.name,
        short: input.short.toUpperCase(),
      });
      return repo.createTherapyType(ado);
    },

    async updateTherapyType(id, input) {
      const ado = UpdateTherapyTypeADO.parse({
        name: input.name,
        short: input.short ? input.short.toUpperCase() : undefined,
        active: input.active,
      });
      const updated = await repo.updateTherapyType(id, ado);
      if (!updated) {
        throw new NotFound('NOT_FOUND', 'Therapy type not found');
      }
      return updated;
    },
  };
}

export const settingsService = createSettingsService();

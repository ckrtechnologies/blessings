import { z } from '../../shared/docs/zod.js';
import {
  HolidayEntity,
  OwnerAvailabilityEntity,
  RoomEntity,
  TherapyTypeEntity,
} from '../../models/index.js';

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

export const idParams = z.object({
  id: z.string().uuid('Invalid ID'),
});

export const updateSettingsBody = z.object({
  centre_name: z.string().trim().min(2).max(150).optional(),
  centre_city: z.string().trim().max(120).optional(),
  centre_phone: z.string().trim().min(10).max(20).optional(),
  centre_address: z.string().trim().max(300).optional(),
  upi_id: z.string().trim().max(120).optional(),
  upi_name: z.string().trim().max(120).optional(),
});

export const updateAvailabilityBody = z.object({
  kind: z.enum(['opd', 'ptm']),
  weekdays: z.array(z.number().int().min(1).max(7)).min(1),
  slots: z.array(z.string().regex(timeRegex, 'Time must be HH:MM (24h)')).min(1),
});

export const createHolidayBody = z.object({
  holidayDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format'),
  name: z.string().trim().min(2).max(120),
  category: z.string().trim().max(60).optional().default('Festival'),
  appliesTo: z.string().trim().max(80).optional().default('All (Centre Closed)'),
  note: z.string().trim().max(250).optional().nullable(),
});

export const createRoomBody = z.object({
  name: z.string().trim().min(2).max(80),
  floor: z.string().trim().max(40).optional().default('Ground Floor'),
  roomType: z.string().trim().max(80).optional().default('General Therapy'),
  capacity: z.number().int().min(1).max(20).optional().default(2),
});

export const updateRoomBody = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  floor: z.string().trim().max(40).optional(),
  roomType: z.string().trim().max(80).optional(),
  capacity: z.number().int().min(1).max(20).optional(),
  active: z.boolean().optional(),
});

export const createTherapyTypeBody = z.object({
  name: z.string().trim().min(2).max(100),
  short: z.string().trim().min(2).max(20),
});

export const updateTherapyTypeBody = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  short: z.string().trim().min(2).max(20).optional(),
  active: z.boolean().optional(),
});

export const AvailabilitySlotADO = OwnerAvailabilityEntity.omit({ id: true });
export const CreateHolidayADO = HolidayEntity.omit({ id: true });
export const CreateRoomADO = RoomEntity.omit({ id: true, active: true });
export const UpdateRoomADO = RoomEntity.omit({ id: true }).partial();
export const CreateTherapyTypeADO = TherapyTypeEntity.omit({ id: true, active: true });
export const UpdateTherapyTypeADO = TherapyTypeEntity.omit({ id: true }).partial();

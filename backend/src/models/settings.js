import { z } from '../shared/docs/zod.js';

export const OwnerAvailabilityEntity = z.object({
  id: z.string().uuid(),
  kind: z.enum(['opd', 'ptm']),
  weekday: z.number().int().min(1).max(7),
  start_at: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
});

export const HolidayEntity = z.object({
  id: z.string().uuid(),
  name: z.string().min(2).max(120),
  holiday_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  category: z.string().max(60),
  applies_to: z.string().max(80),
  note: z.string().max(250).nullable(),
});

export const RoomEntity = z.object({
  id: z.string().uuid(),
  name: z.string().min(2).max(80),
  floor: z.string().max(40),
  room_type: z.string().max(80),
  capacity: z.number().int().min(1).max(20),
  active: z.boolean(),
});

export const TherapyTypeEntity = z.object({
  id: z.string().uuid(),
  name: z.string().min(2).max(100),
  short: z.string().min(2).max(20),
  active: z.boolean(),
});

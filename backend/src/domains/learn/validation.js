import { z } from '../../shared/docs/zod.js';

export const videoIdParams = z.object({
  id: z.string().uuid('Invalid video ID'),
});

export const listVideosQuery = z.object({
  topic: z.string().trim().max(80).optional(),
  q: z.string().trim().max(80).optional(),
  isShort: z.enum(['true', 'false']).optional(),
  all: z.enum(['1', 'true']).optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(500).optional().default(20),
});

export const playlistIdParams = z.object({
  playlistId: z.string().trim().min(2).max(120),
});

export const patchVideoBody = z.object({
  topic: z.string().trim().max(80).optional().nullable(),
  pinned: z.boolean().optional(),
  hidden: z.boolean().optional(),
});

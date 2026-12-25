import { z } from '../../shared/docs/zod.js';

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const peerParams = z.object({
  peerId: z.string().uuid('Invalid user ID'),
});

export const sendMessageBody = z.object({
  receiverId: z.string().uuid('Invalid receiver ID'),
  body: z.string().trim().min(1, 'Message cannot be empty').max(4000, 'Message too long'),
});

export const monitorHistoryQuery = z.object({
  user1Id: z.string().uuid('Invalid user1Id'),
  user2Id: z.string().uuid('Invalid user2Id'),
  from: z.string().regex(dateRegex, 'Use YYYY-MM-DD').optional(),
  to: z.string().regex(dateRegex, 'Use YYYY-MM-DD').optional(),
});

export const registerDeviceTokenBody = z.object({
  fcmToken: z.string().trim().min(10, 'Invalid FCM token').max(4096),
  platform: z.enum(['android', 'ios', 'web']),
  app: z.enum(['parent', 'therapist', 'admin', 'frontdesk']),
});

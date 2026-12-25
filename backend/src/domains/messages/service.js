import { BadRequest, NotFound } from '../../shared/errors/index.js';
import { getFirebaseMessaging } from '../../config/firebaseAdmin.js';
import logger from '../../shared/logger.js';
import { messagesRepository } from './repository.js';

let realtimeEmitter = null;

export function registerMessagesRealtimeEmitter(fn) {
  realtimeEmitter = fn;
}

export function createMessagesService(repo = messagesRepository) {
  return {
    async listMyConversations(userId) {
      return repo.listMyConversations(userId);
    },

    async getThread(myUserId, peerId) {
      const peer = await repo.findUserById(peerId);
      if (!peer) throw new NotFound('NOT_FOUND', 'User not found');
      await repo.markThreadRead(myUserId, peerId);
      return repo.listThread(myUserId, peerId);
    },

    async sendMessage({ senderUser, receiverId, body }) {
      if (senderUser.id === receiverId) {
        throw new BadRequest('SELF_MESSAGE', 'Cannot send a message to yourself');
      }
      const receiver = await repo.findUserById(receiverId);
      if (!receiver) throw new NotFound('NOT_FOUND', 'Recipient user not found');

      const msg = await repo.insertMessage({
        senderId: senderUser.id,
        receiverId,
        body,
      });

      const enriched = {
        ...msg,
        senderName: senderUser.name,
        receiverName: receiver.name,
      };

      if (realtimeEmitter) {
        realtimeEmitter(enriched);
      }

      // Dispatch FCM push notification when receiver has registered device tokens
      try {
        const tokenRows = await repo.listDeviceTokensForUser(receiverId);
        const fcm = getFirebaseMessaging();
        if (fcm && tokenRows.length > 0) {
          const tokens = tokenRows.map((t) => t.fcmToken).filter(Boolean);
          if (tokens.length > 0) {
            const resp = await fcm.sendEachForMulticast({
              tokens,
              notification: {
                title: senderUser.name || 'New Message',
                body: body.slice(0, 140),
              },
              data: {
                kind: 'chat',
                senderId: String(senderUser.id),
                link: 'messages',
              },
            });
            const deadTokens = [];
            resp.responses.forEach((r, idx) => {
              if (!r.success && ['messaging/registration-token-not-registered', 'messaging/invalid-registration-token'].includes(r.error?.code)) {
                deadTokens.push(tokens[idx]);
              }
            });
            if (deadTokens.length > 0) {
              await repo.deleteDeviceTokens(deadTokens);
            }
            logger.info(
              { receiverId, successCount: resp.successCount, failureCount: resp.failureCount },
              'Dispatched FCM chat notification'
            );
          }
        }
      } catch (err) {
        logger.warn({ err: err.message, receiverId }, 'FCM push dispatch skipped');
      }

      return enriched;
    },

    async listSystemMonitorPairs() {
      const rows = await repo.listSystemMonitorPairs();
      return rows.map((r) => ({
        id: r.id,
        user1: { id: r.user1Id, name: r.user1Name, role: r.user1Role, avatarUrl: r.user1Avatar },
        user2: { id: r.user2Id, name: r.user2Name, role: r.user2Role, avatarUrl: r.user2Avatar },
        lastMessage: r.lastMessage,
        lastMessageAt: r.lastMessageAt,
        messageCount: r.messageCount,
      }));
    },

    async getMonitorHistory(queryParams) {
      return repo.listMonitorHistory(queryParams);
    },

    async listContacts(myUserId) {
      return repo.listContacts(myUserId);
    },

    async registerDeviceToken({ userId, fcmToken, platform, app }) {
      return repo.upsertDeviceToken({ userId, fcmToken, platform, app });
    },
  };
}

export const messagesService = createMessagesService();

import { respond } from '../../shared/http/respond.js';
import { messagesService } from './service.js';

export function createMessagesController(service = messagesService) {
  return {
    async listChats(req, res) {
      return respond.ok(res, await service.listMyConversations(req.user.id));
    },

    async getThread(req, res) {
      return respond.ok(res, await service.getThread(req.user.id, req.validated.params.peerId));
    },

    async send(req, res) {
      const created = await service.sendMessage({
        senderUser: req.user,
        receiverId: req.validated.body.receiverId,
        body: req.validated.body.body,
      });
      return respond.created(res, created);
    },

    async listMonitor(_req, res) {
      return respond.ok(res, await service.listSystemMonitorPairs());
    },

    async monitorHistory(req, res) {
      return respond.ok(res, await service.getMonitorHistory(req.validated.query));
    },

    async listContacts(req, res) {
      return respond.ok(res, await service.listContacts(req.user.id));
    },

    async registerDeviceToken(req, res) {
      const saved = await service.registerDeviceToken({
        userId: req.user.id,
        ...req.validated.body,
      });
      return respond.ok(res, saved);
    },
  };
}

export const messagesController = createMessagesController();

import { Router } from 'express';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { authorize } from '../../shared/middleware/authorize.js';
import { validate } from '../../shared/middleware/validate.js';
import { messagesController } from './controller.js';
import { monitorHistoryQuery, peerParams, registerDeviceTokenBody, sendMessageBody } from './validation.js';

export function createMessagesRouter(controller = messagesController) {
  const router = Router();
  router.use(authenticate);

  router.get('/chats', controller.listChats);
  router.get('/contacts', controller.listContacts);
  router.post('/device-token', validate({ body: registerDeviceTokenBody }), controller.registerDeviceToken);
  router.get('/thread/:peerId', validate({ params: peerParams }), controller.getThread);
  router.post('/', validate({ body: sendMessageBody }), controller.send);

  router.get('/monitor', authorize('super_admin', 'admin'), controller.listMonitor);
  router.get(
    '/monitor/history',
    authorize('super_admin', 'admin'),
    validate({ query: monitorHistoryQuery }),
    controller.monitorHistory
  );

  return router;
}

export default createMessagesRouter();

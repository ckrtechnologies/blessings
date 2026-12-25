import app from './app.js';
import { appConfig } from './config/secrets.js';
import logger from './shared/logger.js';
import { attachChatSocket } from './sockets/chatSocket.js';

const server = app.listen(appConfig.port, () => {
  logger.info({ port: appConfig.port, env: appConfig.nodeEnv }, 'Blessings API listening');
});

attachChatSocket(server);

function shutdown(signal) {
  logger.info({ signal }, 'Shutting down Blessings API');
  server.close(() => {
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

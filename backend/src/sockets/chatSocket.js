import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { appConfig, authConfig } from '../config/secrets.js';
import logger from '../shared/logger.js';
import { registerMessagesRealtimeEmitter } from '../domains/messages/service.js';

export function attachChatSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: appConfig.corsOrigins,
      methods: ['GET', 'POST'],
      credentials: false,
    },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next();
    try {
      const payload = jwt.verify(token, authConfig.jwtSecret);
      socket.userId = payload.sub;
    } catch {
      // Allow identify fallback if token expired; REST endpoints still enforce JWT
    }
    return next();
  });

  io.on('connection', (socket) => {
    if (socket.userId) {
      socket.join(`user:${socket.userId}`);
    }

    socket.on('identify', (userId) => {
      if (!userId) return;
      socket.userId = String(userId);
      socket.join(`user:${socket.userId}`);
    });

    socket.on('join_chat', ({ senderId, receiverId } = {}) => {
      if (!senderId || !receiverId) return;
      const room = [String(senderId), String(receiverId)].sort().join(':');
      socket.join(`chat:${room}`);
    });

    socket.on('typing_start', ({ senderId, receiverId } = {}) => {
      if (!senderId || !receiverId) return;
      io.to(`user:${receiverId}`).emit('typing_start', { senderId });
    });

    socket.on('typing_stop', ({ senderId, receiverId } = {}) => {
      if (!senderId || !receiverId) return;
      io.to(`user:${receiverId}`).emit('typing_stop', { senderId });
    });

    socket.on('disconnect', () => {});
  });

  registerMessagesRealtimeEmitter((msg) => {
    io.to(`user:${msg.senderId}`).emit('receive_message', msg);
    io.to(`user:${msg.receiverId}`).emit('receive_message', msg);
  });

  logger.info('Socket.IO chat server attached');
  return io;
}

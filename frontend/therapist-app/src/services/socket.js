import { io } from 'socket.io-client';
import { env } from '@config/env';

const SOCKET_URL = env.apiBaseUrl.replace(/\/api(\/v1)?\/?$/, '');

export const socket = io(SOCKET_URL, {
  autoConnect: false,
  transports: ['websocket', 'polling'],
});

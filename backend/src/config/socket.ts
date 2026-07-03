import { Server as HttpServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import { env } from './env';
import { logger } from '../utils/logger';
import jwt from 'jsonwebtoken';
import cookie from 'cookie';

let io: SocketIOServer | null = null;

export interface JwtPayload {
  _id: string;
  email: string;
  username: string;
  role: string;
}

/**
 * Initializes the Socket.IO server attached to the Express HTTP server.
 * Must be called once during bootstrap.
 */
export function initSocketIO(httpServer: HttpServer): SocketIOServer {
  io = new SocketIOServer(httpServer, {
    cors: {
      origin: env.FRONTEND_URL,
      credentials: true,
    },
    // Use long-polling as fallback for environments without WebSocket
    transports: ['websocket', 'polling'],
  });

  // JWT authentication middleware for Socket.IO
  io.use((socket: Socket, next) => {
    try {
      const cookieHeader = socket.handshake.headers.cookie;
      if (!cookieHeader) {
        return next(new Error('Authentication required'));
      }

      const cookies = cookie.parse(cookieHeader);
      const token = cookies['access_token'];

      if (!token) {
        return next(new Error('Authentication required'));
      }

      const payload = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
      (socket as any).user = payload;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const user = (socket as any).user as JwtPayload;
    const userRoom = `user:${user._id}`;

    // Join personal room so we can emit targeted events
    socket.join(userRoom);
    logger.debug(`Socket connected: ${socket.id} → room ${userRoom}`);

    socket.on('disconnect', () => {
      logger.debug(`Socket disconnected: ${socket.id}`);
    });
  });

  logger.info('Socket.IO server initialized');

  const { redisSubscriber } = require('./redis');
  redisSubscriber.subscribe('socket:emit').catch((e: any) => {
    logger.error('Failed to subscribe to socket:emit channel', e);
  });
  
  redisSubscriber.on('message', (channel: string, message: string) => {
    if (channel === 'socket:emit') {
      try {
        const { room, event, data } = JSON.parse(message);
        io?.to(room).emit(event, data);
      } catch (e) {
        logger.error('Failed to process socket:emit message', e);
      }
    }
  });

  return io;
}

/**
 * Returns the initialized Socket.IO instance.
 * Throws if Socket.IO has not been initialized yet.
 */
export function getIO(): SocketIOServer {
  if (!io) {
    throw new Error('Socket.IO not initialized. Call initSocketIO() first.');
  }
  return io;
}

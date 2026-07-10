import { Server as HttpServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import { env } from './env';
import { logger } from '../utils/logger';
import jwt from 'jsonwebtoken';
import * as cookiePkg from 'cookie';

function parseCookie(header: string): Record<string, string> {
  const parseFn = (cookiePkg as any).parse || (cookiePkg as any).parseCookie || (cookiePkg as any).default?.parse || (cookiePkg as any).default?.parseCookie;
  return parseFn ? parseFn(header) : {};
}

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
    transports: ['websocket', 'polling'],
  });

  // JWT authentication middleware for Socket.IO
  io.use((socket: Socket, next) => {
    try {
      const cookieHeader = socket.handshake.headers.cookie;
      if (!cookieHeader) {
        return next(new Error('Authentication required'));
      }

      const cookies = parseCookie(cookieHeader);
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

    // Track which contest rooms this socket has joined so we can rejoin on reconnect
    const contestRooms = new Set<string>();

    // Join personal room so we can emit targeted events (e.g. submission updates)
    socket.join(userRoom);
    logger.debug(`Socket connected: ${socket.id} → personal room ${userRoom}`);

    /**
     * join_room — client requests to join a contest broadcast room.
     * Expected payload: room name string, e.g. "contest_<contestId>"
     * Sends acknowledgement back so the client knows the join succeeded.
     */
    socket.on('join_room', (room: string, ack?: (res: { success: boolean }) => void) => {
      if (typeof room !== 'string' || !room.trim()) {
        if (typeof ack === 'function') ack({ success: false });
        return;
      }
      socket.join(room);
      // Track for reconnect restore
      if (room.startsWith('contest_')) {
        contestRooms.add(room);
      }
      logger.debug(`Socket ${socket.id} joined room: ${room}`);
      if (typeof ack === 'function') ack({ success: true });
    });

    /**
     * leave_room — client explicitly leaves a contest room (e.g. arena unmount).
     */
    socket.on('leave_room', (room: string, ack?: (res: { success: boolean }) => void) => {
      if (typeof room !== 'string') {
        if (typeof ack === 'function') ack({ success: false });
        return;
      }
      socket.leave(room);
      contestRooms.delete(room);
      logger.debug(`Socket ${socket.id} left room: ${room}`);
      if (typeof ack === 'function') ack({ success: true });
    });

    socket.on('disconnect', () => {
      logger.debug(`Socket disconnected: ${socket.id}`);
    });

    /**
     * On reconnect the client will re-emit join_room for any active rooms.
     * This handler ensures previously tracked rooms are restored server-side.
     */
    socket.on('reconnect_rooms', () => {
      for (const room of contestRooms) {
        socket.join(room);
        logger.debug(`Socket ${socket.id} re-joined room after reconnect: ${room}`);
      }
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

/**
 * Safe version of getIO() — returns null instead of throwing.
 * Use this in places where a missing Socket.IO instance should degrade gracefully.
 */
export function getIOSafely(): SocketIOServer | null {
  return io;
}

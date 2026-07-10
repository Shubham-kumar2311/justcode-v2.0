import { Server as SocketIOServer, Socket } from 'socket.io';

import * as cookiePkg from 'cookie';
import jwt from 'jsonwebtoken';

function parseCookie(header: string): Record<string, string> {
  const parseFn = (cookiePkg as any).parse || (cookiePkg as any).parseCookie || (cookiePkg as any).default?.parse || (cookiePkg as any).default?.parseCookie;
  return parseFn ? parseFn(header) : {};
}

import { env } from '../../../config/env';
import { logger } from '../../../utils/logger';
import { redisClient } from '../../../config/redis';
import { authService } from '../../auth/auth.service';

// Handlers (to be implemented)
import { registerPresenceHandlers } from './presence.handler';
import { registerReconnectHandlers } from './reconnect.handler';
import { registerEditorHandlers } from './editor.handler';
import { registerChatHandlers } from './chat.handler';
import { registerExecutionHandlers } from './execution.handler';
import { registerContestHandlers } from './contest.handler';
import { registerSpectatorHandlers } from './spectator.handler';

export interface JwtPayload {
  _id: string;
  email: string;
  username: string;
  role: string;
}

export interface RoomSocket extends Socket {
  user?: JwtPayload;
  roomId?: string;
}

export function initRoomsNamespace(io: SocketIOServer) {
  const roomsNamespace = io.of('/rooms');

  // Redis adapter is handled at the root Socket.IO instance in config/socket.ts if needed, or by pub/sub

  // Authentication Middleware
  roomsNamespace.use(async (socket: RoomSocket, next) => {
    try {
      const cookieHeader = socket.handshake.headers.cookie;
      let token: string | undefined;
      let refreshToken: string | undefined;

      if (cookieHeader) {
        const cookies = parseCookie(cookieHeader);
        token = cookies['access_token'] || cookies['uid'];
        refreshToken = cookies['refresh_token'];
      }

      if (!token && socket.handshake.auth?.token) {
        token = socket.handshake.auth.token;
      }

      if (token) {
        try {
          const payload = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
          socket.user = payload;
          return next();
        } catch (err) {
          if (!(err instanceof jwt.TokenExpiredError) && !refreshToken) {
            throw err;
          }
        }
      }

      if (refreshToken) {
        const { user } = await authService.refreshTokens(refreshToken);
        socket.user = {
          _id: user._id.toString(),
          email: user.email,
          username: user.username,
          role: user.role as string,
        };
        return next();
      }

      logger.error('Socket /rooms auth error: No valid token found');
      return next(new Error('Authentication required'));
    } catch (err: any) {
      logger.error(`Socket /rooms auth error: ${err.message}`, err);
      return next(new Error('Invalid token'));
    }
  });

  // Rate limiter middleware (basic implementation)
  const windowMs = 1000;
  const maxEvents = 100;
  
  roomsNamespace.use((socket: RoomSocket, next) => {
    let events = 0;
    let windowStart = Date.now();

    socket.use((packet, _next) => {
      const now = Date.now();
      if (now - windowStart > windowMs) {
        events = 0;
        windowStart = now;
      }
      events++;
      if (events > maxEvents) {
        return _next(new Error('Rate limit exceeded'));
      }
      _next();
    });
    next();
  });

  roomsNamespace.on('connection', (socket: RoomSocket) => {
    logger.debug(`Socket connected to /rooms: ${socket.id} (User: ${socket.user?.username})`);

    registerPresenceHandlers(roomsNamespace, socket);
    registerReconnectHandlers(roomsNamespace, socket);
    registerEditorHandlers(roomsNamespace, socket);
    registerChatHandlers(roomsNamespace, socket);
    registerExecutionHandlers(roomsNamespace, socket);
    registerContestHandlers(roomsNamespace, socket);
    registerSpectatorHandlers(roomsNamespace, socket);

    socket.on('disconnect', () => {
      logger.debug(`Socket disconnected from /rooms: ${socket.id}`);
    });
  });

  logger.info('Socket.IO /rooms namespace initialized');
}

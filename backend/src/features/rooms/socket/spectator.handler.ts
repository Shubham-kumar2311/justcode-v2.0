import { Namespace } from 'socket.io';
import { RoomSocket } from './rooms.namespace';
import { redisClient } from '../../../config/redis';
import { logger } from '../../../utils/logger';

export function registerSpectatorHandlers(io: Namespace, socket: RoomSocket) {
  socket.on('follow-participant', async (targetUserId: string, ack?: (res: any) => void) => {
    if (!socket.user || !socket.roomId) return;
    
    try {
      if (redisClient.status === 'ready') {
        // Store the follow relationship
        // Key: following:{socketId} -> targetUserId
        await redisClient.set(`following:${socket.id}`, targetUserId);
      }
      
      if (ack) ack({ success: true });
    } catch (err) {
      logger.error('follow-participant error', err);
      if (ack) ack({ success: false });
    }
  });

  socket.on('unfollow-participant', async (ack?: (res: any) => void) => {
    if (!socket.user || !socket.roomId) return;
    
    try {
      if (redisClient.status === 'ready') {
        await redisClient.del(`following:${socket.id}`);
      }
      
      if (ack) ack({ success: true });
    } catch (err) {
      logger.error('unfollow-participant error', err);
      if (ack) ack({ success: false });
    }
  });
}

// Additional note: The editor handler would check this redis key to forward specific cursor updates, 
// but for MVP, cursor updates are broadcasted to the whole room, so the frontend can just filter 
// or auto-scroll to the followed user's cursor without backend intervention.

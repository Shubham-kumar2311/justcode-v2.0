import { Namespace } from 'socket.io';
import { RoomSocket } from './rooms.namespace';
import { CodingRoom } from '../models/codingRoom.model';
import { RoomParticipant } from '../models/roomParticipant.model';
import { redisClient } from '../../../config/redis';
import { logger } from '../../../utils/logger';
import { RoomChatMessage } from '../models/roomChatMessage.model';

export function registerReconnectHandlers(io: Namespace, socket: RoomSocket) {
  socket.on('reconnect-session', async (data: { roomId: string; pendingYjsUpdates?: any }, ack?: (res: any) => void) => {
    try {
      if (!socket.user) return;
      const { roomId } = data;

      const room = await CodingRoom.findById(roomId);
      if (!room) {
        if (ack) ack({ success: false, error: 'Room not found' });
        return;
      }

      const participant = await RoomParticipant.findOne({ roomId, userId: socket.user._id });
      if (!participant || participant.approvalStatus !== 'approved') {
        if (ack) ack({ success: false, error: 'Not a member' });
        return;
      }

      // Abort the disconnect grace period
      if (redisClient.status === 'ready') {
        await redisClient.del(`disconnect:${roomId}:${socket.user._id}`);
      }

      socket.join(`room_${roomId}`);
      socket.roomId = roomId;

      participant.isOnline = true;
      participant.presenceState = 'online';
      participant.socketId = socket.id;
      await participant.save();

      if (redisClient.status === 'ready') {
        await redisClient.hset(`presence:${roomId}:${socket.user._id}`, 'state', 'online');
        await redisClient.hset(`presence:${roomId}:${socket.user._id}`, 'lastSeen', Date.now());
      }

      // Get initial state
      const chatHistory = await RoomChatMessage.find({ roomId }).sort({ createdAt: -1 }).limit(50).lean();
      chatHistory.reverse();

      const participants = await RoomParticipant.find({ roomId }).populate('userId', 'username avatar').lean();
      
      const payload = {
        success: true,
        settings: room.settings,
        chatHistory,
        participants: participants.map((p: any) => ({
          userId: p.userId?._id?.toString() || p.userId,
          username: p.userId?.username,
          avatar: p.userId?.avatar,
          role: p.role,
          presenceState: p.presenceState,
          isOnline: p.isOnline || true,
        })),
      };

      if (ack) ack(payload);

      io.to(`room_${roomId}`).emit('user-presence', {
        userId: socket.user._id,
        presenceState: 'online',
      });


    } catch (err) {
      logger.error('reconnect-session error', err);
      if (ack) ack({ success: false, error: 'Internal error' });
    }
  });
}

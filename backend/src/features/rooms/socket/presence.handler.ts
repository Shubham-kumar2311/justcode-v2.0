import { Namespace } from 'socket.io';
import { RoomSocket } from './rooms.namespace';
import { CodingRoom } from '../models/codingRoom.model';
import { RoomParticipant } from '../models/roomParticipant.model';
import { redisClient } from '../../../config/redis';
import { logger } from '../../../utils/logger';

export function registerPresenceHandlers(io: Namespace, socket: RoomSocket) {
  socket.on('join-room', async (roomId: string, ack?: (res: any) => void) => {
    try {
      if (!socket.user) return;
      
      const room = await CodingRoom.findById(roomId);
      if (!room) {
        if (ack) ack({ success: false, error: 'Room not found' });
        return;
      }

      const participant = await RoomParticipant.findOne({ roomId, userId: socket.user._id });
      if (!participant || participant.approvalStatus !== 'approved') {
        if (ack) ack({ success: false, error: 'Not a member or pending approval' });
        return;
      }

      socket.join(`room_${roomId}`);
      socket.roomId = roomId;
      
      participant.isOnline = true;
      participant.presenceState = 'online';
      participant.socketId = socket.id;
      await participant.save();

      // Store in redis for fast presence updates
      if (redisClient.status === 'ready') {
        await redisClient.hset(`presence:${roomId}:${socket.user._id}`, 'state', 'online');
        await redisClient.hset(`presence:${roomId}:${socket.user._id}`, 'lastSeen', Date.now());
      }

      io.to(`room_${roomId}`).emit('user-joined', {
        userId: socket.user._id,
        username: socket.user.username,
        role: participant.role,
        presenceState: 'online',
      });

      const allParticipants = await RoomParticipant.find({ roomId }).populate('userId', 'username avatar');
      const participantsList = allParticipants.map((p: any) => ({
        userId: p.userId?._id?.toString() || p.userId,
        username: p.userId?.username,
        avatar: p.userId?.avatar,
        role: p.role,
        presenceState: p.presenceState,
        isOnline: p.isOnline
      }));

      if (ack) ack({ success: true, participants: participantsList });
    } catch (err) {
      logger.error('join-room error', err);
      if (ack) ack({ success: false, error: 'Internal error' });
    }
  });

  socket.on('leave-room', async (roomId: string, ack?: (res: any) => void) => {
    if (!socket.user) return;
    
    socket.leave(`room_${roomId}`);
    
    if (socket.roomId === roomId) {
      socket.roomId = undefined;
    }

    try {
      const participant = await RoomParticipant.findOne({ roomId, userId: socket.user._id });
      if (participant) {
        participant.isOnline = false;
        participant.presenceState = 'offline';
        participant.socketId = undefined;
        await participant.save();
      }

      if (redisClient.status === 'ready') {
        await redisClient.del(`presence:${roomId}:${socket.user._id}`);
      }

      io.to(`room_${roomId}`).emit('user-left', { userId: socket.user._id });

      if (ack) ack({ success: true });
    } catch (err) {
      logger.error('leave-room error', err);
      if (ack) ack({ success: false });
    }
  });

  socket.on('presence-update', async (state: string) => {
    if (!socket.user || !socket.roomId) return;
    
    // Update redis
    if (redisClient.status === 'ready') {
      await redisClient.hset(`presence:${socket.roomId}:${socket.user._id}`, 'state', state);
      await redisClient.hset(`presence:${socket.roomId}:${socket.user._id}`, 'lastSeen', Date.now());
    }

    // Broadcast
    io.to(`room_${socket.roomId}`).emit('user-presence', {
      userId: socket.user._id,
      presenceState: state,
    });
  });

  socket.on('disconnect', async () => {
    if (!socket.user || !socket.roomId) return;
    
    const roomId = socket.roomId;
    const userId = socket.user._id;

    // Grace period setup: We store disconnect intent in Redis
    if (redisClient.status === 'ready') {
      await redisClient.setex(`disconnect:${roomId}:${userId}`, 30, 'true');
    }

    // After 30s, check if still disconnected
    setTimeout(async () => {
      try {
        if (redisClient.status === 'ready') {
          const isDisconnected = await redisClient.get(`disconnect:${roomId}:${userId}`);
          if (!isDisconnected) return; // Reconnected!
          await redisClient.del(`disconnect:${roomId}:${userId}`);
        }

        const participant = await RoomParticipant.findOne({ roomId, userId });
        if (participant && participant.socketId === socket.id) {
          participant.isOnline = false;
          participant.presenceState = 'offline';
          participant.socketId = undefined;
          await participant.save();
          
          if (redisClient.status === 'ready') {
            await redisClient.del(`presence:${roomId}:${userId}`);
          }

          io.to(`room_${roomId}`).emit('user-left', { userId });
          
          // Trigger host transfer if host left
          if (participant.role === 'host') {
            const { roomService } = await import('../room.service');
            const newHostId = await roomService.transferHostOnDisconnect(participant.roomId, participant.userId);
            if (newHostId) {
               io.to(`room_${roomId}`).emit('host-transferred', { oldHostId: userId, newHostId });
            }
          }
        }
      } catch (err) {
        logger.error('disconnect cleanup error', err);
      }
    }, 30000);
  });
}

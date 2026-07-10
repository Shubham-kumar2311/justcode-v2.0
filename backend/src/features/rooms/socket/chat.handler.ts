import { Namespace } from 'socket.io';
import { RoomSocket } from './rooms.namespace';
import { CodingRoom } from '../models/codingRoom.model';
import { RoomChatMessage } from '../models/roomChatMessage.model';
import { playbackService } from '../playback.service';
import { logger } from '../../../utils/logger';
import mongoose from 'mongoose';

export function registerChatHandlers(io: Namespace, socket: RoomSocket) {
  socket.on('chat-message', async (data: { content: string, type?: 'message' | 'system' }, ack?: (res: any) => void) => {
    if (!socket.user || !socket.roomId) return;
    
    try {
      const room = await CodingRoom.findById(socket.roomId).select('settings');
      if (!room) return;

      if (!room.settings.allowChat) {
        if (ack) ack({ success: false, error: 'Chat is disabled' });
        return;
      }

      // TODO: Spectator check. If role is spectator and spectatorCanChat is false, deny.
      // Assuming we have participant role on socket or we check DB.
      // For performance, you could attach role to socket.user in join-room.
      
      const message = await RoomChatMessage.create({
        roomId: socket.roomId,
        userId: socket.user._id,
        content: data.content,
        type: data.type || 'message',
      });

      const messagePayload = {
        id: message._id,
        userId: socket.user._id,
        username: socket.user.username,
        content: message.content,
        type: message.type,
        createdAt: message.createdAt,
      };

      io.to(`room_${socket.roomId}`).emit('chat-message', messagePayload);
      
      playbackService.appendEvent(new mongoose.Types.ObjectId(socket.roomId), 'chat-message', messagePayload, new mongoose.Types.ObjectId(socket.user._id));

      if (ack) ack({ success: true });
    } catch (err) {
      logger.error('chat-message error', err);
      if (ack) ack({ success: false });
    }
  });

  socket.on('chat-history', async (ack?: (res: any) => void) => {
    if (!socket.roomId) return;
    try {
      const messages = await RoomChatMessage.find({ roomId: socket.roomId })
        .sort({ createdAt: -1 })
        .limit(50)
        .populate('userId', 'username avatar')
        .lean();
      
      messages.reverse();
      
      const formattedMessages = messages.map(m => ({
        id: m._id,
        userId: (m.userId as any)?._id?.toString() || m.userId,
        username: (m.userId as any)?.username,
        content: m.content,
        type: m.type,
        createdAt: m.createdAt,
      }));

      socket.emit('chat-history', { messages: formattedMessages });
      if (ack) ack({ success: true });
    } catch (err) {
      logger.error('chat-history error', err);
      if (ack) ack({ success: false });
    }
  });
}

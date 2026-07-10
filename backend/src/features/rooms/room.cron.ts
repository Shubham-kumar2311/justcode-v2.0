import cron from 'node-cron';
import { CodingRoom } from './models/codingRoom.model';
import { RoomParticipant } from './models/roomParticipant.model';
import { RoomPlaybackEvent } from './models/roomPlaybackEvent.model';
import { getIOSafely } from '../../config/socket';
import { logger } from '../../utils/logger';
import { redisClient } from '../../config/redis';

export function startRoomCron() {
  // Contest countdown & auto-start: Runs every 1 second
  setInterval(async () => {
    try {
      const roomsToStart = await CodingRoom.find({
        status: 'waiting',
        autoStart: true, // Only if autoStart is on, or host pressed "Start" (which could set a flag)
      });

      const io = getIOSafely();

      for (const room of roomsToStart) {
        if (room.countdownSeconds > 0) {
          room.countdownSeconds -= 1;
          await room.save();
          if (io) {
            io.to(`room_${room._id}`).emit('contest-countdown', { secondsRemaining: room.countdownSeconds });
          }
        } else {
          room.status = 'active';
          room.startTime = new Date();
          await room.save();
          if (io) {
            io.to(`room_${room._id}`).emit('room-started', { startTime: room.startTime });
          }
        }
      }
    } catch (err) {
      logger.error('Room countdown cron error', err);
    }
  }, 1000);

  // Contest auto-end: Runs every 1 minute
  cron.schedule('* * * * *', async () => {
    try {
      const now = new Date();
      const roomsToEnd = await CodingRoom.find({
        status: 'active',
        endTime: { $lte: now },
      });

      const io = getIOSafely();

      for (const room of roomsToEnd) {
        room.status = 'ended';
        await room.save();
        if (io) {
          io.to(`room_${room._id}`).emit('room-ended', { reason: 'time-up' });
        }
      }
    } catch (err) {
      logger.error('Room auto-end cron error', err);
    }
  });

  // Presence idle sweep: Runs every 1 minute
  cron.schedule('* * * * *', async () => {
    try {
      if (redisClient.status !== 'ready') return;
      
      const now = Date.now();
      const idleThreshold = 60 * 1000; // 60s

      const onlineParticipants = await RoomParticipant.find({ isOnline: true });
      const io = getIOSafely();

      for (const p of onlineParticipants) {
        const lastSeenStr = await redisClient.hget(`presence:${p.roomId}:${p.userId}`, 'lastSeen');
        if (lastSeenStr) {
          const lastSeen = parseInt(lastSeenStr, 10);
          if (now - lastSeen > idleThreshold && p.presenceState !== 'idle') {
            p.presenceState = 'idle';
            await p.save();
            await redisClient.hset(`presence:${p.roomId}:${p.userId}`, 'state', 'idle');
            
            if (io) {
              io.to(`room_${p.roomId}`).emit('user-presence', {
                userId: p.userId,
                presenceState: 'idle',
              });
            }
          }
        }
      }
    } catch (err) {
      logger.error('Presence idle sweep cron error', err);
    }
  });

  // Playback TTL cleanup: Runs every 24 hours
  cron.schedule('0 0 * * *', async () => {
    try {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      await RoomPlaybackEvent.deleteMany({ timestamp: { $lt: thirtyDaysAgo } });
    } catch (err) {
      logger.error('Playback TTL cleanup cron error', err);
    }
  });

  // Pending approval timeout: Runs every 5 minutes
  cron.schedule('*/5 * * * *', async () => {
    try {
      const fifteenMinsAgo = new Date();
      fifteenMinsAgo.setMinutes(fifteenMinsAgo.getMinutes() - 15);

      const pendingParticipants = await RoomParticipant.find({
        approvalStatus: 'pending',
        createdAt: { $lt: fifteenMinsAgo }
      });

      for (const p of pendingParticipants) {
        p.approvalStatus = 'rejected';
        await p.save();
      }
    } catch (err) {
      logger.error('Pending approval timeout cron error', err);
    }
  });

  logger.info('Room cron jobs started');
}

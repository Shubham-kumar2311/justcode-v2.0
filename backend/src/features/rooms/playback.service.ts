import mongoose from 'mongoose';
import { RoomPlaybackEvent } from './models/roomPlaybackEvent.model';
import { CodingRoom } from './models/codingRoom.model';

export class PlaybackService {
  public async appendEvent(
    roomId: mongoose.Types.ObjectId,
    type: string,
    data: Record<string, unknown>,
    userId?: mongoose.Types.ObjectId
  ): Promise<void> {
    try {
      const room = await CodingRoom.findById(roomId);
      if (!room || !room.settings.enablePlayback || !room.startTime) return;

      const now = new Date();
      const offsetMs = now.getTime() - room.startTime.getTime();
      if (offsetMs < 0) return; // Should not happen if room is started

      await RoomPlaybackEvent.create({
        roomId,
        timestamp: now,
        offsetMs,
        type,
        userId,
        data,
      });
    } catch (err) {
      console.error('Failed to append playback event', err);
    }
  }

  public async getPlaybackManifest(roomId: string | mongoose.Types.ObjectId) {
    const room = await CodingRoom.findById(roomId);
    if (!room) throw new Error('Room not found');

    const eventCount = await RoomPlaybackEvent.countDocuments({ roomId });
    const lastEvent = await RoomPlaybackEvent.findOne({ roomId }).sort({ offsetMs: -1 });

    const durationMs = lastEvent ? lastEvent.offsetMs : 0;

    return {
      roomId: room._id,
      title: room.title,
      mode: room.mode,
      startTime: room.startTime,
      endTime: room.endTime,
      eventCount,
      durationMs,
    };
  }

  public async getPlaybackEvents(
    roomId: string | mongoose.Types.ObjectId,
    fromOffsetMs: number,
    toOffsetMs: number,
    limit: number = 1000
  ) {
    const events = await RoomPlaybackEvent.find({
      roomId,
      offsetMs: { $gte: fromOffsetMs, $lte: toOffsetMs },
    })
      .sort({ offsetMs: 1 })
      .limit(limit)
      .lean();

    return events;
  }
}

export const playbackService = new PlaybackService();

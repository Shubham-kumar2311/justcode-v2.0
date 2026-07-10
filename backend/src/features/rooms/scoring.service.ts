import mongoose from 'mongoose';
import { CodingRoom } from './models/codingRoom.model';
import { ContestScore, IContestScore } from './models/contestScore.model';
import { RoomParticipant } from './models/roomParticipant.model';
import { AppError, NotFoundError } from '../../shared/errors';
import { getIOSafely } from '../../config/socket';

export class ScoringService {
  public computeTieBreaker(standings: any[]) {
    // Standard ICPC rules: rank by solved (desc), then penalty (asc), then last accepted time (asc)
    standings.sort((a, b) => {
      if (a.solved !== b.solved) return b.solved - a.solved;
      if (a.penalty !== b.penalty) return a.penalty - b.penalty;
      if (a.lastAcceptedAt && b.lastAcceptedAt) {
        return new Date(a.lastAcceptedAt).getTime() - new Date(b.lastAcceptedAt).getTime();
      }
      if (a.lastAcceptedAt) return -1;
      if (b.lastAcceptedAt) return 1;
      return 0;
    });

    standings.forEach((s, index) => {
      s.rank = index + 1;
    });

    return standings;
  }

  public async freezeLeaderboard(roomId: string | mongoose.Types.ObjectId): Promise<void> {
    const room = await CodingRoom.findById(roomId);
    if (!room) throw new NotFoundError('Room not found');

    room.frozenAt = new Date();
    await room.save();

    const io = getIOSafely();
    if (io) {
      io.to(`room_${roomId.toString()}`).emit('leaderboard-frozen', {});
    }
  }

  public async unfreezeLeaderboard(roomId: string | mongoose.Types.ObjectId): Promise<void> {
    const room = await CodingRoom.findById(roomId);
    if (!room) throw new NotFoundError('Room not found');

    room.frozenAt = undefined;
    await room.save();

    const io = getIOSafely();
    if (io) {
      io.to(`room_${roomId.toString()}`).emit('leaderboard-unfrozen', {});
      
      // Emit full updated standings after unfreeze
      const standings = await ContestScore.find({ roomId }).populate('userId', 'username avatar').lean();
      const rankedStandings = this.computeTieBreaker(standings);
      io.to(`room_${roomId.toString()}`).emit('leaderboard-update', rankedStandings);
    }
  }

  public async createVirtualParticipant(roomId: string | mongoose.Types.ObjectId, userId: mongoose.Types.ObjectId) {
    const room = await CodingRoom.findById(roomId);
    if (!room || room.status !== 'ended' || !room.settings.virtualParticipation) {
      throw new AppError('Virtual participation is not available for this room', 400);
    }

    const participantCount = await RoomParticipant.countDocuments({ roomId, userId });
    if (participantCount > 0) {
      throw new AppError('You are already a participant in this room', 400);
    }

    // Add as participant to track virtual submissions
    await RoomParticipant.create({
      roomId,
      userId,
      role: 'participant',
      isOnline: true,
      presenceState: 'online',
    });
  }
}

export const scoringService = new ScoringService();

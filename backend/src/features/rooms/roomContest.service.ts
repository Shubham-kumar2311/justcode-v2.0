import mongoose from 'mongoose';
import { CodingRoom } from './models/codingRoom.model';
import { ContestScore } from './models/contestScore.model';
import { RoomContestSubmission } from './models/roomContestSubmission.model';
import { RoomParticipant } from './models/roomParticipant.model';
import { AppError, NotFoundError } from '../../shared/errors';
import { scoringService } from './scoring.service';
import { getIOSafely } from '../../config/socket';
import { logger } from '../../utils/logger';

export class RoomContestService {
  public async submitCode(roomId: string, userId: mongoose.Types.ObjectId, problemId: string, code: string, language: string) {
    const room = await CodingRoom.findById(roomId);
    if (!room || room.status !== 'active') {
      throw new AppError('Room is not currently active', 400);
    }
    
    if (!room.settings.allowSubmission) {
      throw new AppError('Submissions are not allowed in this room', 400);
    }

    const participant = await RoomParticipant.findOne({ roomId, userId });
    if (!participant || participant.role === 'spectator') {
      throw new AppError('You must be a participant to submit', 403);
    }

    const problemObjId = new mongoose.Types.ObjectId(problemId);
    if (!room.problemIds.includes(problemObjId)) {
      throw new AppError('Problem does not belong to this room', 400);
    }

    // Call global submission service
    const { submissionService } = await import('../submissions/submission.service');
    const result = await submissionService.submitCode(userId.toString(), { code, language, problemId });
    const submissionId = result.submissionId;

    const now = new Date();
    const elapsedMinutes = room.startTime ? Math.floor((now.getTime() - room.startTime.getTime()) / 60000) : 0;

    const roomSubmission = await RoomContestSubmission.create({
      roomId,
      userId,
      problemId: problemObjId,
      submissionId,
      verdict: null,
      score: 0,
      penalty: elapsedMinutes,
      submittedAt: now,
    });

    return { submissionId, roomContestSubmissionId: roomSubmission._id };
  }

  public async updateStandingAfterVerdict(roomContestSubmissionId: string, verdict: string): Promise<void> {
    try {
      const roomSub = await RoomContestSubmission.findById(roomContestSubmissionId);
      if (!roomSub) return;

      roomSub.verdict = verdict;
      if (verdict === 'ACCEPTED') roomSub.score = 100;
      await roomSub.save();

      const room = await CodingRoom.findById(roomSub.roomId).lean();
      if (!room) return;

      const elapsedMinutes = room.startTime ? Math.floor((roomSub.submittedAt.getTime() - room.startTime.getTime()) / 60000) : 0;
      const penaltyPerWA = room.settings.penaltyPerWA ?? 20;

      let standing = await ContestScore.findOne({ roomId: roomSub.roomId, userId: roomSub.userId });
      if (!standing) {
        standing = new ContestScore({
          roomId: roomSub.roomId,
          userId: roomSub.userId,
          solved: 0,
          score: 0,
          penalty: 0,
          problemResults: [],
        });
      }

      const pidStr = roomSub.problemId.toString();
      let pr = standing.problemResults.find((p) => p.problemId.toString() === pidStr);
      if (!pr) {
        standing.problemResults.push({
          problemId: roomSub.problemId,
          solved: false,
          attempts: 0,
          penalty: 0,
          firstSolveTime: null,
          lastVerdict: null,
        });
        pr = standing.problemResults[standing.problemResults.length - 1];
      }

      pr.attempts += 1;
      pr.lastVerdict = verdict;

      if (verdict === 'ACCEPTED' && !pr.solved) {
        pr.solved = true;
        pr.firstSolveTime = elapsedMinutes;
        
        if (room.scoringMode === 'icpc') {
          pr.penalty = elapsedMinutes + (pr.attempts - 1) * penaltyPerWA;
          standing.penalty += pr.penalty;
          standing.score = standing.solved + 1; 
        } else if (room.scoringMode === 'codeforces') {
          // Simplistic codeforces decay model for MVP
          const decay = Math.max(0.5, 1 - (elapsedMinutes * 0.004));
          standing.score += Math.floor(room.settings.codeforcesMaxScore * decay);
        } else {
          standing.score += 1; // solved count mode
        }

        standing.solved += 1;
        standing.lastAcceptedAt = roomSub.submittedAt;
      }

      await standing.save();

      const io = getIOSafely();
      if (io && !room.frozenAt) {
        // Broadcast leaderboard update if not frozen
        const allStandings = await ContestScore.find({ roomId: room._id }).populate('userId', 'username avatar').lean();
        const ranked = scoringService.computeTieBreaker(allStandings);
        io.to(`room_${room._id.toString()}`).emit('leaderboard-update', ranked);
      }

      // Also emit individual problem solved event for toast notifications
      if (verdict === 'ACCEPTED') {
        io?.to(`room_${room._id.toString()}`).emit('problem-solved', { userId: roomSub.userId, problemId: roomSub.problemId });
      }

    } catch (err) {
      logger.error('Failed to update Room ContestStanding', err);
    }
  }

  public async getContestAnalytics(roomId: string) {
    const submissions = await RoomContestSubmission.find({ roomId }).lean();
    const scores = await ContestScore.find({ roomId }).lean();

    const totalSubmissions = submissions.length;
    const acceptedSubmissions = submissions.filter((s) => s.verdict === 'ACCEPTED').length;
    const acceptanceRate = totalSubmissions > 0 ? (acceptedSubmissions / totalSubmissions) * 100 : 0;

    const problemSolveCounts: Record<string, number> = {};
    let totalAttempts = 0;
    
    for (const score of scores) {
      for (const pr of score.problemResults) {
        if (pr.solved) {
          const key = pr.problemId.toString();
          problemSolveCounts[key] = (problemSolveCounts[key] || 0) + 1;
        }
        totalAttempts += pr.attempts;
      }
    }

    const avgAttempts = scores.length > 0 ? totalAttempts / scores.length : 0;

    return { totalSubmissions, acceptedSubmissions, acceptanceRate, problemSolveCounts, avgAttempts };
  }

  public async getPerProblemLeaderboard(roomId: string, problemId: string) {
    const scores = await ContestScore.find({ roomId }).populate('userId', 'username avatar').lean();
    
    // Filter to those who attempted the problem
    const problemScores = scores.map(s => {
      const pr = s.problemResults.find(p => p.problemId.toString() === problemId);
      return {
        userId: s.userId,
        solved: pr?.solved || false,
        attempts: pr?.attempts || 0,
        penalty: pr?.penalty || 0,
        firstSolveTime: pr?.firstSolveTime,
      };
    }).filter(s => s.attempts > 0);

    problemScores.sort((a, b) => {
      if (a.solved !== b.solved) return a.solved ? -1 : 1;
      return a.penalty - b.penalty;
    });

    return problemScores;
  }

  public async unlockEditorial(roomId: string, problemId: string, hostId: mongoose.Types.ObjectId) {
    const room = await CodingRoom.findById(roomId);
    if (!room) throw new NotFoundError('Room not found');
    if (!room.createdBy.equals(hostId)) throw new AppError('Only host can unlock editorial', 403);
    
    // Logic to expose editorial to room members.
    // In our system, we can emit an event.
    const io = getIOSafely();
    if (io) {
      io.to(`room_${roomId}`).emit('editorial-unlocked', { problemId });
    }
  }
}

export const roomContestService = new RoomContestService();

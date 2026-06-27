import { Request, Response, NextFunction } from 'express';
import { Contest } from './contest.model';
import { ContestRegistration } from './contestRegistration.model';
import { ContestSubmission } from './contestSubmission.model';
import { NotFoundError, AppError } from '../../shared/errors';
import mongoose, { PipelineStage } from 'mongoose';
import { getIO } from '../../config/socket';

export class ContestController {
  // ─── CRUD (Task 167) ────────────────────────────────────────────────────────

  public createContest = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const contest = await Contest.create({
        ...req.body,
        createdBy: req.user!._id,
      });
      res.status(201).json({ success: true, data: contest });
    } catch (error) {
      next(error);
    }
  };

  public getContests = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const contests = await Contest.find().sort({ startTime: -1 });
      res.status(200).json({ success: true, data: contests });
    } catch (error) {
      next(error);
    }
  };

  public getContest = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const contest = await Contest.findById(req.params.id).populate('problemIds', 'title difficulty frontend_id topics acceptance_rate');
      if (!contest) throw new NotFoundError('Contest not found');
      res.status(200).json({ success: true, data: contest });
    } catch (error) {
      next(error);
    }
  };

  public updateContest = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const contest = await Contest.findByIdAndUpdate(req.params.id, req.body, { new: true });
      if (!contest) throw new NotFoundError('Contest not found');
      res.status(200).json({ success: true, data: contest });
    } catch (error) {
      next(error);
    }
  };

  public deleteContest = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const contest = await Contest.findByIdAndDelete(req.params.id);
      if (!contest) throw new NotFoundError('Contest not found');
      res.status(200).json({ success: true, data: {} });
    } catch (error) {
      next(error);
    }
  };

  // ─── REGISTRATION (Task 168) ───────────────────────────────────────────────

  public registerForContest = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const contest = await Contest.findById(req.params.id);
      if (!contest) throw new NotFoundError('Contest not found');
      if (contest.status === 'ended') throw new AppError('Contest has already ended', 400);

      const existingRegistration = await ContestRegistration.findOne({ contestId: contest._id, userId: req.user!._id });
      if (existingRegistration) {
        throw new AppError('Already registered for this contest', 400);
      }

      const registration = await ContestRegistration.create({
        contestId: contest._id,
        userId: req.user!._id
      });

      res.status(201).json({ success: true, data: registration });
    } catch (error) {
      next(error);
    }
  };

  public getRegistrations = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const registrations = await ContestRegistration.find({ contestId: req.params.id }).populate('userId', 'username avatar');
      res.status(200).json({ success: true, count: registrations.length, data: registrations });
    } catch (error) {
      next(error);
    }
  };

  // ─── SUBMISSION (Task 169) ─────────────────────────────────────────────────

  public submitContestProblem = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id: contestId } = req.params;
      const { problemId, submissionId, score, penalty } = req.body;
      const userId = req.user!._id;

      const contest = await Contest.findById(contestId);
      if (!contest) throw new NotFoundError('Contest not found');
      if (contest.status !== 'active') throw new AppError('Contest is not active', 400);

      const registration = await ContestRegistration.findOne({ contestId, userId });
      if (!registration) throw new AppError('You are not registered for this contest', 400);

      // Ensure it is within time limit
      const now = new Date();
      if (now < contest.startTime || now > contest.endTime) {
        throw new AppError('Contest is not active right now', 400);
      }

      // Record the submission
      const contestSubmission = await ContestSubmission.create({
        contestId,
        userId,
        problemId,
        submissionId,
        score,
        penalty
      });

      // Emit Socket.IO event for leaderboard update
      const io = getIO();
      if (io) {
        io.to(`contest_${contestId}`).emit('leaderboard_update', {
          contestId,
          userId,
          score,
          penalty
        });
      }

      res.status(201).json({ success: true, data: contestSubmission });
    } catch (error) {
      next(error);
    }
  };

  // ─── LEADERBOARD (Task 170) ────────────────────────────────────────────────

  public getLeaderboard = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id: contestId } = req.params;
      
      // Basic grouping by user
      const pipeline: PipelineStage[] = [
        { $match: { contestId: new mongoose.Types.ObjectId(contestId) } },
        { 
          $group: { 
            _id: '$userId', 
            totalScore: { $sum: '$score' },
            totalPenalty: { $sum: '$penalty' },
            submissions: { $push: '$$ROOT' }
          }
        },
        { $sort: { totalScore: -1, totalPenalty: 1 } },
        {
          $lookup: {
            from: 'users',
            localField: '_id',
            foreignField: '_id',
            as: 'user'
          }
        },
        { $unwind: '$user' },
        {
          $project: {
            userId: '$_id',
            username: '$user.username',
            avatar: '$user.avatar',
            totalScore: 1,
            totalPenalty: 1
          }
        }
      ];

      // Note: we'd ideally run this aggregate or just fetch and compute in JS.
      // Doing simple aggregate for now. We will use Mongoose aggregate properly.
      const leaderboard = await ContestSubmission.aggregate(pipeline);

      res.status(200).json({ success: true, data: leaderboard });
    } catch (error) {
      next(error);
    }
  };
}

export const contestController = new ContestController();

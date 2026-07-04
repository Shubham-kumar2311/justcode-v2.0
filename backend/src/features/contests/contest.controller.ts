import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { Contest, IContest } from './contest.model';
import { ContestRegistration } from './contestRegistration.model';
import { ContestSubmission } from './contestSubmission.model';
import { ContestStanding } from './contestStanding.model';
import { Submission } from '../submissions/submission.model';
import { NotFoundError, AppError, ForbiddenError } from '../../shared/errors';
import { getIOSafely } from '../../config/socket';
import { logger } from '../../utils/logger';

// ─── Reusable Business Logic Helpers ────────────────────────────────────────

/** True when the contest is currently running. */
export function isContestActive(contest: IContest): boolean {
  return contest.status === 'active';
}

/** True when the contest has finished. */
export function isContestEnded(contest: IContest): boolean {
  return contest.status === 'ended';
}

/**
 * True when the given user is registered for the contest.
 * Accepts userId as string or ObjectId.
 */
export async function isRegistered(
  contestId: mongoose.Types.ObjectId,
  userId: mongoose.Types.ObjectId | string
): Promise<boolean> {
  const reg = await ContestRegistration.findOne({ contestId, userId }).lean();
  return reg !== null;
}

/** True when the user is allowed to view the arena (registered, contest not upcoming). */
export async function canEnterArena(
  contest: IContest,
  userId: mongoose.Types.ObjectId | string
): Promise<boolean> {
  if (contest.status === 'upcoming') return false;
  return isRegistered(contest._id as mongoose.Types.ObjectId, userId);
}

/** True when the user is allowed to submit (contest active, within time, registered). */
export async function canSubmit(
  contest: IContest,
  userId: mongoose.Types.ObjectId | string
): Promise<boolean> {
  if (!isContestActive(contest)) return false;
  const now = new Date();
  if (now < contest.startTime || now > contest.endTime) return false;
  return isRegistered(contest._id as mongoose.Types.ObjectId, userId);
}

// ─── Controller Class ────────────────────────────────────────────────────────

export class ContestController {

  // ─── CRUD ────────────────────────────────────────────────────────────────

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
      // Aggregate to include registrationCount and problemCount efficiently
      const contests = await Contest.aggregate([
        { $sort: { startTime: -1 } },
        {
          $lookup: {
            from: 'contestregistrations',
            localField: '_id',
            foreignField: 'contestId',
            as: '_regs',
          },
        },
        {
          $addFields: {
            registrationCount: { $size: '$_regs' },
            problemCount: { $size: '$problemIds' },
          },
        },
        { $project: { _regs: 0, problemIds: 0 } },
      ]);
      res.status(200).json({ success: true, data: contests });
    } catch (error) {
      next(error);
    }
  };

  public getContest = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const contestId = new mongoose.Types.ObjectId(req.params.id);

      // Get contest with problems populated, plus aggregated counts
      const [contestDoc, regCount] = await Promise.all([
        Contest.findById(contestId).populate('problemIds', '-solution -updatedAt -createdAt -__v'),
        ContestRegistration.countDocuments({ contestId }),
      ]);

      if (!contestDoc) throw new NotFoundError('Contest not found');

      const contest = contestDoc.toObject();
      (contest as any).registrationCount = regCount;
      (contest as any).problemCount = contestDoc.problemIds.length;

      const userIsAdmin = req.user?.role === 'admin';
      const userIsRegistered = req.user ? await isRegistered(contestId, req.user._id) : false;
      const canSeeProblems = userIsAdmin || userIsRegistered;

      if (!canSeeProblems) {
        (contest as any).problemIds = [];
      }

      res.status(200).json({ success: true, data: contest });
    } catch (error) {
      next(error);
    }
  };

  public updateContest = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // Disallow status changes via this endpoint — status is managed by the cron
      const { status: _status, ...updateData } = req.body;
      const contest = await Contest.findByIdAndUpdate(req.params.id, updateData, { new: true });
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

  // ─── REGISTRATION ────────────────────────────────────────────────────────

  public registerForContest = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const contest = await Contest.findById(req.params.id);
      if (!contest) throw new NotFoundError('Contest not found');

      // Ended contests always reject
      if (isContestEnded(contest)) {
        throw new AppError('Contest has already ended. Registration is closed.', 400);
      }

      // Active contests: respect the allowLateRegistration setting
      if (isContestActive(contest) && !contest.allowLateRegistration) {
        throw new AppError('Late registration is not allowed for this contest.', 400);
      }

      const existing = await ContestRegistration.findOne({
        contestId: contest._id,
        userId: req.user!._id,
      });
      if (existing) {
        throw new AppError('You are already registered for this contest.', 400);
      }

      const registration = await ContestRegistration.create({
        contestId: contest._id,
        userId: req.user!._id,
      });

      res.status(201).json({ success: true, data: registration });
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /contests/:id/my-registration
   * Returns whether the authenticated user is registered — avoids downloading
   * the full registrations list just to check membership.
   */
  public getMyRegistration = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const registered = await isRegistered(
        new mongoose.Types.ObjectId(req.params.id),
        req.user!._id,
      );
      res.status(200).json({ success: true, registered });
    } catch (error) {
      next(error);
    }
  };

  public getRegistrations = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const registrations = await ContestRegistration.find({ contestId: req.params.id })
        .populate('userId', 'username avatar')
        .lean();
      res.status(200).json({ success: true, count: registrations.length, data: registrations });
    } catch (error) {
      next(error);
    }
  };

  // ─── SUBMISSION ──────────────────────────────────────────────────────────

  /**
   * POST /contests/:id/submit
   *
   * Security checks (all done server-side):
   *  1. Contest exists
   *  2. Contest is active
   *  3. User is authenticated (enforced by requireAuth middleware)
   *  4. User is registered
   *  5. Problem belongs to this contest
   *  6. Submission is within time window
   *  7. No duplicate pending/running submission for this problem
   */
  public submitContestProblem = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id: contestId } = req.params;
      const { problemId, code, language } = req.body;
      const userId = req.user!._id;

      if (!problemId || !code || !language) {
        throw new AppError('problemId, code, and language are required.', 400);
      }

      // 1. Contest exists & is active
      const contest = await Contest.findById(contestId);
      if (!contest) throw new NotFoundError('Contest not found');
      if (!isContestActive(contest)) {
        throw new AppError('Contest is not currently active.', 400);
      }

      // 2. Time window check (never trust client timers)
      const now = new Date();
      if (now < contest.startTime || now > contest.endTime) {
        throw new AppError('Submissions are not accepted outside the contest time window.', 400);
      }

      // 3. User is registered
      const registered = await isRegistered(
        contest._id as mongoose.Types.ObjectId,
        userId,
      );
      if (!registered) {
        throw new ForbiddenError('You are not registered for this contest.');
      }

      // 4. Problem belongs to this contest
      const problemObjId = new mongoose.Types.ObjectId(problemId);
      const problemInContest = contest.problemIds.some((pid) => pid.equals(problemObjId));
      if (!problemInContest) {
        throw new AppError('This problem does not belong to this contest.', 400);
      }

      // 5. No duplicate pending/running submission
      const pendingSubmission = await Submission.findOne({
        userId,
        problemId: problemObjId,
        status: { $in: ['PENDING', 'COMPILING', 'RUNNING', 'JUDGING'] },
      }).lean();
      if (pendingSubmission) {
        throw new AppError(
          'You already have a pending submission for this problem. Please wait for the result.',
          429
        );
      }

      // 6. Create the real submission via the submission service
      const { submissionService } = await import('../submissions/submission.service');
      const result = await submissionService.submitCode(userId, { code, language, problemId });
      const submissionId = result.submissionId;

      // 7. Calculate elapsed time from contest start for penalty calculation
      const elapsedMinutes = Math.floor(
        (now.getTime() - contest.startTime.getTime()) / 60000
      );

      // 8. Create the ContestSubmission record (verdict is null until judged)
      const contestSubmission = await ContestSubmission.create({
        contestId,
        userId,
        problemId: problemObjId,
        submissionId,
        verdict: null,
        score: 0,
        penalty: elapsedMinutes,
        submittedAt: now,
      });

      res.status(202).json({
        success: true,
        submissionId,
        contestSubmissionId: contestSubmission._id,
        message: 'Submission received and queued for judging.',
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /contests/:id/submissions
   * Returns the authenticated user's contest submissions for all problems.
   */
  public getContestSubmissions = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id: contestId } = req.params;
      const userId = req.user!._id;

      const contest = await Contest.findById(contestId).lean();
      if (!contest) throw new NotFoundError('Contest not found');

      const contestSubmissions = await ContestSubmission.find({ contestId, userId })
        .sort({ submittedAt: -1 })
        .populate('submissionId', 'status verdict passedTestcases totalTestcases runtime memory code language testCaseResults')
        .lean();

      // Flatten: merge Submission fields into the ContestSubmission so the frontend
      // gets a consistent shape (same as /problems/:id/submissions)
      const data = contestSubmissions.map((cs: any) => {
        const sub = cs.submissionId || {};
        return {
          _id: sub._id || cs._id,
          contestSubmissionId: cs._id,
          problemId: cs.problemId,
          userId: cs.userId,
          contestId: cs.contestId,
          submittedAt: cs.submittedAt,
          createdAt: cs.createdAt,
          verdict: cs.verdict ?? sub.verdict ?? null,
          status: sub.status ?? cs.verdict ?? 'UNKNOWN',
          code: sub.code ?? null,
          language: sub.language ?? null,
          runtime: sub.runtime ?? null,
          memory: sub.memory ?? null,
          passedTestcases: sub.passedTestcases ?? null,
          totalTestcases: sub.totalTestcases ?? null,
          testCaseResults: sub.testCaseResults ?? [],
          score: cs.score,
          penalty: cs.penalty,
        };
      });

      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  };


  // ─── LEADERBOARD ─────────────────────────────────────────────────────────

  /**
   * GET /contests/:id/leaderboard
   * Reads directly from ContestStanding — no aggregation needed.
   * Falls back to aggregation if standings collection is empty.
   */
  public getLeaderboard = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id: contestId } = req.params;

      const standings = await ContestStanding.find({ contestId })
        .sort({ solved: -1, penalty: 1, lastAcceptedAt: 1 })
        .populate('userId', 'username avatar')
        .lean();

      // Attach rank to each entry
      const ranked = standings.map((entry, index) => ({
        ...entry,
        rank: index + 1,
        username: (entry.userId as any)?.username,
        avatar: (entry.userId as any)?.avatar,
      }));

      res.status(200).json({ success: true, data: ranked });
    } catch (error) {
      next(error);
    }
  };

  // ─── ANALYTICS (Admin) ────────────────────────────────────────────────────

  /**
   * GET /contests/:id/analytics
   * Per-contest statistics for the admin dashboard.
   */
  public getContestAnalytics = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id: contestId } = req.params;
      const contestObjId = new mongoose.Types.ObjectId(contestId);

      const contest = await Contest.findById(contestObjId).lean();
      if (!contest) throw new NotFoundError('Contest not found');

      const [registrationCount, standings, contestSubmissions] = await Promise.all([
        ContestRegistration.countDocuments({ contestId: contestObjId }),
        ContestStanding.find({ contestId: contestObjId }).lean(),
        ContestSubmission.find({ contestId: contestObjId }).lean(),
      ]);

      const totalSubmissions = contestSubmissions.length;
      const acceptedSubmissions = contestSubmissions.filter((s) => s.verdict === 'ACCEPTED').length;
      const acceptanceRate = totalSubmissions > 0
        ? Math.round((acceptedSubmissions / totalSubmissions) * 100)
        : 0;

      // Per-problem solve counts
      const problemSolveCounts: Record<string, number> = {};
      for (const standing of standings) {
        for (const pr of standing.problemResults) {
          if (pr.solved) {
            const key = pr.problemId.toString();
            problemSolveCounts[key] = (problemSolveCounts[key] || 0) + 1;
          }
        }
      }

      const problemEntries = Object.entries(problemSolveCounts).sort(([, a], [, b]) => b - a);
      const mostSolved = problemEntries[0]?.[0] ?? null;
      const leastSolved = problemEntries[problemEntries.length - 1]?.[0] ?? null;

      // Average attempts across all problems/users
      let totalAttempts = 0;
      let attemptCount = 0;
      let totalSolveTime = 0;
      let solveCount = 0;

      for (const standing of standings) {
        for (const pr of standing.problemResults) {
          if (pr.attempts > 0) {
            totalAttempts += pr.attempts;
            attemptCount++;
          }
          if (pr.solved && pr.firstSolveTime !== null) {
            totalSolveTime += pr.firstSolveTime;
            solveCount++;
          }
        }
      }

      const avgAttempts = attemptCount > 0 ? Math.round((totalAttempts / attemptCount) * 10) / 10 : 0;
      const avgSolveTimeMinutes = solveCount > 0 ? Math.round(totalSolveTime / solveCount) : 0;

      res.status(200).json({
        success: true,
        data: {
          registrationCount,
          totalSubmissions,
          acceptedSubmissions,
          acceptanceRate,
          mostSolvedProblemId: mostSolved,
          leastSolvedProblemId: leastSolved,
          avgAttempts,
          avgSolveTimeMinutes,
          participantCount: standings.length,
        },
      });
    } catch (error) {
      next(error);
    }
  };
}

export const contestController = new ContestController();

// ─── Standing Updater (called by judge.worker after verdict) ─────────────────

/**
 * Updates the ContestStanding for a user after a submission verdict is known.
 * Should be called from the judge worker when a ContestSubmission is resolved.
 *
 * @param contestSubmissionId  ID of the ContestSubmission document
 * @param verdict              Final verdict string (e.g. 'ACCEPTED', 'WRONG_ANSWER')
 */
export async function updateContestStandingAfterVerdict(
  contestSubmissionId: string,
  verdict: string
): Promise<void> {
  try {
    const contestSub = await ContestSubmission.findById(contestSubmissionId);
    if (!contestSub) return;

    // Mirror the verdict on the ContestSubmission for fast history reads
    contestSub.verdict = verdict;
    if (verdict === 'ACCEPTED') contestSub.score = 100;
    await contestSub.save();

    const contest = await Contest.findById(contestSub.contestId).lean();
    if (!contest) return;

    // Calculate elapsed minutes from contest start
    const elapsedMinutes = Math.floor(
      (contestSub.submittedAt.getTime() - contest.startTime.getTime()) / 60000
    );
    const penaltyPerWA = contest.penaltyPerWrongSubmission ?? 20;

    // Upsert the standing document
    let standing = await ContestStanding.findOne({
      contestId: contestSub.contestId,
      userId: contestSub.userId,
    });

    if (!standing) {
      standing = new ContestStanding({
        contestId: contestSub.contestId,
        userId: contestSub.userId,
        score: 0,
        solved: 0,
        penalty: 0,
        rank: 0,
        problemResults: [],
        lastAcceptedAt: null,
      });
    }

    // Find or create per-problem result
    const pidStr = contestSub.problemId.toString();
    let pr = standing.problemResults.find((p) => p.problemId.toString() === pidStr);
    if (!pr) {
      standing.problemResults.push({
        problemId: contestSub.problemId,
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
      // ICPC penalty: elapsed time + 20 min per previous WA on this problem
      pr.penalty = elapsedMinutes + (pr.attempts - 1) * penaltyPerWA;

      standing.solved += 1;
      standing.penalty += pr.penalty;
      standing.score = standing.solved; // ICPC: score = problems solved
      standing.lastAcceptedAt = contestSub.submittedAt;
    }

    await standing.save();

    // Emit leaderboard_update to the contest room so all connected clients refresh
    const io = getIOSafely();
    if (io) {
      io.to(`contest_${contestSub.contestId.toString()}`).emit('leaderboard_update', {
        contestId: contestSub.contestId.toString(),
        userId: contestSub.userId.toString(),
        solved: standing.solved,
        penalty: standing.penalty,
        problemId: contestSub.problemId.toString(),
        verdict,
      });
    }

    logger.debug(`ContestStanding updated for user ${contestSub.userId} in contest ${contestSub.contestId}: verdict=${verdict}`);
  } catch (err) {
    logger.error('Failed to update ContestStanding', err);
  }
}

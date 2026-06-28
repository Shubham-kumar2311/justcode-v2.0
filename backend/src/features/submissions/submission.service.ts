import { Submission, ISubmission } from './submission.model';
import { User } from '../users/user.model';
import { SubmitCodeInput, SubmissionHistoryQuery } from './submission.validation';
import { PaginatedResponse } from '../../shared/validators/pagination.validator';
import { submissionQueue } from '../../queues/submission.queue';
import { NotFoundError, UnauthorizedError } from '../../shared/errors';
import mongoose from 'mongoose';
import { logger } from '../../utils/logger';

export class SubmissionService {
  /**
   * Creates a new submission (PENDING) and enqueues it for async judging.
   * Returns the submissionId immediately — result comes via Socket.IO.
   */
  public async submitCode(userId: string, data: SubmitCodeInput) {
    const { code, language, problemId } = data;

    // Create submission with PENDING status
    const submission = new Submission({
      userId,
      problemId,
      code,
      language,
      status: 'PENDING',
    });
    const saved = await submission.save();

    // Enqueue to BullMQ for async judging
    await submissionQueue.add(
      'judge-submission',
      { submissionId: saved._id.toString() },
      { jobId: saved._id.toString() }
    );

    return { submissionId: saved._id, status: 'PENDING' };
  }

  /**
   * Get a single submission by ID. User can only fetch their own.
   */
  public async getSubmissionById(submissionId: string, userId: string, withLogs = false): Promise<ISubmission> {
    if (!mongoose.Types.ObjectId.isValid(submissionId)) {
      throw new NotFoundError('Submission');
    }
    const query = Submission.findOne({
      _id: submissionId,
      userId,
    });
    
    if (withLogs) {
      query.select('+executionLogs');
    }
    
    const submission = await query.lean();
    if (!submission) {
      throw new NotFoundError('Submission');
    }
    return submission as unknown as ISubmission;
  }

  /**
   * Get detailed submission result with per-testcase data and execution logs.
   */
  public async getSubmissionResult(submissionId: string, userId: string): Promise<ISubmission> {
    return this.getSubmissionById(submissionId, userId, true);
  }

  /**
   * Get public submission history for any user (by userId param).
   * Returns only accepted/non-code data for public profiles.
   */
  public async getUserSubmissions(targetUserId: string, query: SubmissionHistoryQuery): Promise<PaginatedResponse<ISubmission>> {
    if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
      throw new NotFoundError('User');
    }
    const { page, limit, problemId } = query;
    const skip = (page - 1) * limit;

    const filter: Record<string, unknown> = { userId: targetUserId };
    if (problemId) filter.problemId = problemId;

    const [data, total] = await Promise.all([
      Submission.find(filter)
        .select('-code -testCaseResults') // Hide code and detailed results on public view
        .populate('problemId', 'title difficulty frontend_id slug')
        .sort({ submittedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Submission.countDocuments(filter),
    ]);

    return {
      data: data as unknown as ISubmission[],
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Get all submissions for a problem.
   * Admin sees all; regular users see only their own.
   */
  public async getProblemSubmissions(
    problemId: string,
    requestUserId: string,
    isAdmin: boolean,
    query: SubmissionHistoryQuery
  ): Promise<PaginatedResponse<ISubmission>> {
    if (!mongoose.Types.ObjectId.isValid(problemId)) {
      throw new NotFoundError('Problem');
    }
    const { page, limit } = query;
    const skip = (page - 1) * limit;

    const filter: Record<string, unknown> = { problemId };
    if (!isAdmin) {
      filter.userId = requestUserId; // Non-admin can only see their own
    }

    const [data, total] = await Promise.all([
      Submission.find(filter)
        .select('-code') // Code is large; omit from list view
        .populate('userId', 'username')
        .populate('problemId', 'title difficulty frontend_id slug')
        .sort({ submittedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Submission.countDocuments(filter),
    ]);

    return {
      data: data as unknown as ISubmission[],
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Fetches the submission history for a specific user.
   */
  public async getHistory(userId: string, query: SubmissionHistoryQuery): Promise<PaginatedResponse<ISubmission>> {
    const { page, limit, problemId } = query;
    const skip = (page - 1) * limit;

    const filter: any = { userId };
    if (problemId) {
      filter.problemId = problemId;
    }

    const [data, total] = await Promise.all([
      Submission.find(filter)
        .populate('problemId', 'title difficulty frontend_id slug')
        .sort({ submittedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Submission.countDocuments(filter),
    ]);

    return {
      data: data as unknown as ISubmission[],
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }
}

export const submissionService = new SubmissionService();

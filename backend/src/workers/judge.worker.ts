import { Worker, Job } from 'bullmq';
import mongoose from 'mongoose';
import { queueConnection } from '../config/queue';
import { submissionQueueName } from '../queues/submission.queue';
import { connectToMongoDB } from '../config/db';
import { env } from '../config/env';
import { logger } from '../utils/logger';
import { Submission, SubmissionStatus } from '../features/submissions/submission.model';
import { Testcase } from '../features/problems/testcase.model';
import { executeCode } from '../features/execution/sandbox/executor';
import { compareOutput } from '../features/execution/sandbox/comparator';
import {
  getTestcaseVerdict,
  calculateOverallVerdict,
  TestcaseVerdict,
} from '../features/execution/sandbox/verdict';
import { isDockerAvailable } from '../features/execution/sandbox/docker-sandbox';
import { getIO } from '../config/socket';
import { UserStats } from '../features/users/userStats.model';
import { Cache } from '../utils/cache';

const SUBMISSION_QUEUE = submissionQueueName;
const TIME_LIMIT_MS = 5000;       // 5 seconds per testcase
const MEMORY_LIMIT_MB = 256;
const MEMORY_LIMIT_KB = MEMORY_LIMIT_MB * 1024;

function serializeInput(inputObj: any): string {
  if (typeof inputObj !== 'object' || inputObj === null) return String(inputObj ?? '');
  return Object.values(inputObj)
    .map((val) => {
      if (Array.isArray(val)) return val.join(' ');
      return String(val);
    })
    .join('\n');
}

function serializeOutput(value: any): string {
  if (value === null || value === undefined) return '';
  if (Array.isArray(value)) return value.join(' ');
  return String(value);
}

async function processSubmission(job: Job): Promise<void> {
  const { submissionId } = job.data as { submissionId: string };

  logger.info(`Processing submission ${submissionId}`);

  const submission = await Submission.findById(submissionId);
  if (!submission) {
    logger.error(`Submission ${submissionId} not found`);
    return;
  }

  const emitStatus = (status: SubmissionStatus, extra?: object) => {
    try {
      const { redisClient } = require('../config/redis');
      redisClient.publish('socket:emit', JSON.stringify({
        room: `user:${submission.userId.toString()}`,
        event: 'submission:status_update',
        data: {
          submissionId,
          status,
          ...extra,
        }
      }));
    } catch (e) {
      logger.error('Failed to publish socket emit', e);
    }
  };

  try {
    submission.status = 'COMPILING';
    await submission.save();
    emitStatus('COMPILING');

    const testcaseDoc = await Testcase.findOne({
      problemId: submission.problemId,
      isActive: true,
    });

    const testcases = testcaseDoc?.hiddenTests || [];

    if (testcases.length === 0) {
      submission.status = 'INTERNAL_ERROR';
      submission.verdict = 'INTERNAL_ERROR';
      await submission.save();
      emitStatus('INTERNAL_ERROR');
      return;
    }

    submission.status = 'RUNNING';
    await submission.save();
    emitStatus('RUNNING');

    // Use executionService to multiplex the test cases in O(1) container spawns
    const { executionService } = require('../features/execution/execution.service');
    const result = await executionService.runCode(
      submission.code,
      submission.language,
      submission.problemId.toString(),
      'submit'
    );

    submission.status = 'JUDGING';
    await submission.save();
    emitStatus('JUDGING');

    let verdict: SubmissionStatus = 'ACCEPTED';

    if (result.submissionStatus === 'Compilation Error') {
      verdict = 'COMPILATION_ERROR';
    } else {
      const failedResult = result.testCaseResults.find((r: any) => !r.passed);
      if (failedResult) {
        if (failedResult.error === 'Time Limit Exceeded') verdict = 'TIME_LIMIT_EXCEEDED';
        else if (failedResult.error === 'Memory Limit Exceeded') verdict = 'MEMORY_LIMIT_EXCEEDED';
        else if (failedResult.error === 'Runtime Error' || (failedResult.error && failedResult.error.length > 0)) verdict = 'RUNTIME_ERROR';
        else verdict = 'WRONG_ANSWER';
      }
    }

    const passedTestcases = result.testCaseResults.filter((r: any) => r.passed).length;
    const totalTestcases = result.testCaseResults.length;
    const score = totalTestcases > 0 ? Math.round((passedTestcases / totalTestcases) * 100) : 0;

    submission.status = verdict;
    submission.verdict = verdict;
    submission.runtime = result.runtimeMs || 0;
    submission.memory = result.memoryKB || 0;
    submission.compilationOutput = result.compilationError || null;
    submission.score = score;
    submission.totalTestcases = totalTestcases;
    submission.passedTestcases = passedTestcases;

    submission.testCaseResults = result.testCaseResults.map((r: any, idx: number) => ({
      index: idx,
      input: typeof r.input === 'string' ? r.input : JSON.stringify(r.input),
      expectedOutput: r.expectedOutput,
      actualOutput: r.actualOutput || null,
      passed: r.passed,
      error: r.error || null,
      runtimeMs: result.runtimeMs || 0,
      memoryKB: result.memoryKB || 0,
    }));

    await submission.save();

    if (verdict === 'ACCEPTED') {
      const { User } = await import('../features/users/user.model');
      const { Problem } = await import('../features/problems/problem.model');

      const user = await User.findById(submission.userId);
      const problem = await Problem.findById(submission.problemId);

      if (user && problem) {
        const { userStatsService } = await import('../features/users/userStats.service');
        await userStatsService.recordSolve(submission.userId, submission.problemId, problem.difficulty);

        const { achievementService } = await import('../features/achievements/achievement.service');
        achievementService.checkAchievements(submission.userId.toString()).catch(err => {
          logger.error('Failed to check achievements', err);
        });

        const { leaderboardService } = await import('../features/leaderboard/leaderboard.service');
        leaderboardService.updateScore(submission.userId.toString(), 1).catch(err => {
          logger.error('Failed to update leaderboard', err);
        });
      }
    }

    emitStatus(verdict, {
      verdict: verdict,
      score: score,
      passedTestcases: passedTestcases,
      totalTestcases: totalTestcases,
      runtimeMs: result.runtimeMs || 0,
      memoryKB: result.memoryKB || 0,
    });

    // ── Contest Standing Update ──────────────────────────────────────────────
    // If this submission was made inside a contest, update the ContestStanding.
    // We do this after emitting the status so the user gets their verdict fast.
    try {
      const { ContestSubmission } = await import('../features/contests/contestSubmission.model');
      const { updateContestStandingAfterVerdict } = await import('../features/contests/contest.controller');

      const contestSub = await ContestSubmission.findOne({ submissionId });
      if (contestSub) {
        await updateContestStandingAfterVerdict(contestSub._id.toString(), verdict);
      }
    } catch (contestErr) {
      // Never crash the judge worker because of a contest update failure
      logger.error('Failed to update contest standing after verdict', contestErr);
    }

    logger.info(`Submission ${submissionId} judged: ${verdict} (${passedTestcases}/${totalTestcases})`);
  } catch (err: any) {
    logger.error(`Fatal error processing submission ${submissionId}`, err);
    try {
      await Submission.findByIdAndUpdate(submissionId, {
        status: 'INTERNAL_ERROR',
        verdict: 'INTERNAL_ERROR',
      });
      emitStatus('INTERNAL_ERROR');
    } catch { /* ignore */ }
  }
}

async function startWorker(): Promise<void> {
  logger.info('Starting judge worker...');

  // Ensure Docker is available
  const dockerAvailable = await isDockerAvailable();
  if (!dockerAvailable) {
    logger.error('Docker is not available. Judge worker cannot start.');
    process.exit(1);
  }

  // Connect to MongoDB
  await connectToMongoDB();

  // Start BullMQ worker
  const worker = new Worker(SUBMISSION_QUEUE, processSubmission, {
    connection: queueConnection,
    concurrency: parseInt(process.env.JUDGE_CONCURRENCY || '2', 10),
  });

  worker.on('completed', (job) => {
    logger.info(`Job ${job.id} completed`);
  });

  worker.on('failed', (job, err) => {
    logger.error(`Job ${job?.id} failed`, err);
  });

  worker.on('error', (err) => {
    logger.error('Worker error', err);
  });

  logger.info(`Judge worker started. Listening on queue: ${SUBMISSION_QUEUE}`);

  // Graceful shutdown
  const shutdown = async () => {
    logger.info('Shutting down judge worker...');
    await worker.close();
    await mongoose.disconnect();
    process.exit(0);
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

startWorker().catch((err) => {
  logger.error('Failed to start judge worker', err);
  process.exit(1);
});

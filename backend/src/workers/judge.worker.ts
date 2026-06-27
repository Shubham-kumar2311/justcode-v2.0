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
      const io = getIO();
      io.to(`user:${submission.userId.toString()}`).emit('submission:status_update', {
        submissionId,
        status,
        ...extra,
      });
    } catch {
      // Socket.IO may not be initialized in test environments
    }
  };

  try {
    // Update status to COMPILING
    submission.status = 'COMPILING';
    await submission.save();
    emitStatus('COMPILING');

    // Fetch testcases
    const testcases = await Testcase.find({
      problemId: submission.problemId,
      is_active: true,
    }).sort({ order: 1 });

    if (testcases.length === 0) {
      submission.status = 'INTERNAL_ERROR';
      submission.verdict = 'INTERNAL_ERROR';
      await submission.save();
      emitStatus('INTERNAL_ERROR');
      return;
    }

    // Update status to RUNNING
    submission.status = 'RUNNING';
    await submission.save();
    emitStatus('RUNNING');

    // Execute against each testcase
    const testcaseVerdicts: TestcaseVerdict[] = [];
    let compilationOutput: string | null = null;
    let compilationFailed = false;
    let firstExecutionFailed = false;

    for (let i = 0; i < testcases.length; i++) {
      const tc = testcases[i];

      try {
        const result = await executeCode(
          submission.language,
          submission.code,
          tc.input,
          TIME_LIMIT_MS,
          MEMORY_LIMIT_MB
        );

        // Check for compilation error (exit code 100 from executor)
        if (result.exitCode === 100 && !compilationFailed) {
          compilationFailed = true;
          compilationOutput = result.stderr || 'Compilation failed';
        }

        const passed = result.exitCode === 0 && compareOutput(tc.expected_output, result.stdout);

        const tcVerdict = getTestcaseVerdict({
          passed,
          timedOut: result.timedOut,
          exitCode: result.exitCode,
          memoryKB: result.memoryKB,
          memoryLimitKB: MEMORY_LIMIT_KB,
          stderr: result.stderr,
        });

        testcaseVerdicts.push({
          index: i,
          passed,
          verdict: tcVerdict,
          stdout: result.stdout,
          stderr: result.stderr,
          expectedOutput: tc.expected_output,
          runtimeMs: result.runtimeMs,
          memoryKB: result.memoryKB,
        });

        // Stop early on compilation error
        if (compilationFailed) break;

      } catch (err: any) {
        logger.error(`Testcase ${i} execution error for submission ${submissionId}`, err);
        testcaseVerdicts.push({
          index: i,
          passed: false,
          verdict: 'INTERNAL_ERROR',
          stdout: '',
          stderr: err.message || 'Internal error',
          expectedOutput: tc.expected_output,
          runtimeMs: 0,
          memoryKB: 0,
        });
        firstExecutionFailed = true;
        break;
      }
    }

    // Calculate overall verdict
    submission.status = 'JUDGING';
    await submission.save();
    emitStatus('JUDGING');

    const overall = calculateOverallVerdict(testcaseVerdicts, compilationOutput, compilationFailed);

    // Persist results
    submission.status = overall.verdict;
    submission.verdict = overall.verdict;
    submission.runtime = overall.runtimeMs;
    submission.memory = overall.memoryKB;
    submission.compilationOutput = overall.compilationOutput;
    submission.score = overall.score;
    submission.totalTestcases = overall.totalTestcases;
    submission.passedTestcases = overall.passedTestcases;
    submission.testCaseResults = testcaseVerdicts.map((tv) => ({
      index: tv.index,
      input: testcases[tv.index]?.input ?? '',
      expectedOutput: tv.expectedOutput,
      actualOutput: tv.stdout || null,
      passed: tv.passed,
      error: tv.stderr || null,
      runtimeMs: tv.runtimeMs,
      memoryKB: tv.memoryKB,
    }));

    await submission.save();

    // Update user solved problems list and UserStats if ACCEPTED
    if (overall.verdict === 'ACCEPTED') {
      const { User } = await import('../features/users/user.model');
      const { Problem } = await import('../features/problems/problem.model');
      
      const user = await User.findById(submission.userId);
      const problem = await Problem.findById(submission.problemId);
      
      if (user && problem) {
        const problemExists = user.solvedProblems.some(
          (p) => p.problemId.toString() === submission.problemId.toString()
        );
        
        // Legacy User update
        if (problemExists) {
          await User.updateOne(
            { _id: submission.userId, 'solvedProblems.problemId': submission.problemId },
            { $addToSet: { 'solvedProblems.$.submissions': submission._id } }
          );
        } else {
          await User.updateOne(
            { _id: submission.userId },
            { $push: { solvedProblems: { problemId: submission.problemId, submissions: [submission._id] } } }
          );
        }

        // UserStats Update
        let stats = await UserStats.findOne({ userId: submission.userId });
        if (!stats) {
          stats = new UserStats({ userId: submission.userId });
        }

        // Update solve counts if it's a new problem
        if (!stats.solvedProblems.includes(submission.problemId)) {
          stats.solvedProblems.push(submission.problemId);
          stats.totalSolved += 1;
          if (problem.difficulty === 'Easy') stats.easySolved += 1;
          else if (problem.difficulty === 'Medium') stats.mediumSolved += 1;
          else if (problem.difficulty === 'Hard') stats.hardSolved += 1;
        }

        // Streak calculation
        const now = new Date();
        const todayStr = now.toISOString().split('T')[0];
        
        if (stats.lastSolveDate) {
          const lastDate = new Date(stats.lastSolveDate);
          const yesterday = new Date();
          yesterday.setDate(now.getDate() - 1);
          
          const lastDateStr = lastDate.toISOString().split('T')[0];
          const yesterdayStr = yesterday.toISOString().split('T')[0];

          if (lastDateStr === yesterdayStr) {
            stats.currentStreak += 1;
            stats.lastSolveDate = now;
          } else if (lastDateStr !== todayStr) {
            stats.currentStreak = 1;
            stats.lastSolveDate = now;
          }
        } else {
          stats.currentStreak = 1;
          stats.lastSolveDate = now;
        }

        if (stats.currentStreak > stats.maxStreak) {
          stats.maxStreak = stats.currentStreak;
        }

        // Heatmap tracking
        const historyIndex = stats.solveHistory.findIndex((h: any) => h.date === todayStr);
        if (historyIndex >= 0) {
          stats.solveHistory[historyIndex].count += 1;
        } else {
          stats.solveHistory.push({ date: todayStr, count: 1 });
        }

        await stats.save();
        await Cache.del(`user:stats:${submission.userId.toString()}`);
        await Cache.del(`user:profile:${submission.userId.toString()}`);

        // Check for achievements asynchronously
        const { achievementService } = await import('../features/achievements/achievement.service');
        achievementService.checkAchievements(submission.userId.toString()).catch(err => {
          logger.error('Failed to check achievements', err);
        });

        // Update global leaderboard
        const { leaderboardService } = await import('../features/leaderboard/leaderboard.service');
        leaderboardService.updateScore(submission.userId.toString(), 1).catch(err => {
          logger.error('Failed to update leaderboard', err);
        });
      }
    }

    // Emit final result
    emitStatus(overall.verdict, {
      verdict: overall.verdict,
      score: overall.score,
      passedTestcases: overall.passedTestcases,
      totalTestcases: overall.totalTestcases,
      runtimeMs: overall.runtimeMs,
      memoryKB: overall.memoryKB,
    });

    logger.info(`Submission ${submissionId} judged: ${overall.verdict} (${overall.passedTestcases}/${overall.totalTestcases})`);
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

import http from 'http';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import { env } from './config/env';
import { connectToMongoDB } from './config/db';
import { corsOptions } from './config/cors';
import { logger } from './utils/logger';
import { errorHandler } from './middleware/errorHandler.middleware';
import { authMiddleware } from './middleware/auth.middleware';
import { initSocketIO } from './config/socket';

import { globalLimiter } from './middleware/rateLimiter.middleware';
import { requestLogger } from './middleware/requestLogger.middleware';

// Routes
import { authRoutes } from './features/auth/auth.routes';
import { userRoutes } from './features/users/user.routes';
import { problemRoutes } from './features/problems/problem.routes';
import { searchRoutes } from './features/problems/search.routes';
import { submissionRoutes } from './features/submissions/submission.routes';
import { savedCodeRoutes } from './features/savedcode/savedcode.routes';
import { bookmarkRoutes } from './features/bookmarks/bookmark.routes';
import { executionRoutes } from './features/execution/execution.routes';
import { aiRoutes } from './features/ai/ai.routes';
import { requireAuth } from './middleware/requireAuth.middleware';
import { requireRole } from './middleware/requireRole.middleware';
import { bullBoardRouter } from './queues';
import { dailyChallengeRoutes } from './features/daily-challenges/dailyChallenge.routes';
import { discussionRoutes } from './features/discussions/discussion.routes';
import { playlistRoutes } from './features/playlists/playlist.routes';
import { learningPathRoutes } from './features/learning-paths/learningPath.routes';
import { contestRoutes } from './features/contests/contest.routes';
import { leaderboardRoutes } from './features/leaderboard/leaderboard.routes';
import { adminRoutes } from './features/admin/admin.routes';
import { notificationRoutes } from './features/notifications/notification.routes';
import { roomRoutes } from './features/rooms/room.routes';

const app = express();
app.set('trust proxy', 1); // Trust first proxy (Nginx) for rate limiting
const httpServer = http.createServer(app);

// Middleware
app.use(helmet());
app.use(globalLimiter);
app.use(requestLogger);
app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Admin BullMQ Dashboard
app.use('/api/admin/queues', requireAuth, requireRole('admin'), bullBoardRouter);
app.use(cookieParser());``

// Initialize Passport
import passport from './config/passport';
app.use(passport.initialize());

// Global Auth Middleware (parses JWT on every request, but doesn't block)
app.use(authMiddleware);

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/problems', problemRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/submissions', submissionRoutes);
app.use('/api/saved-code', savedCodeRoutes);
app.use('/api/bookmarks', bookmarkRoutes);
app.use('/api/execution', executionRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/daily-challenge', dailyChallengeRoutes);
app.use('/api/discussions', discussionRoutes);
app.use('/api/playlists', playlistRoutes);
app.use('/api/learning-paths', learningPathRoutes);
app.use('/api/contests', contestRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/rooms', roomRoutes);

// Global Error Handler
app.use(errorHandler);

import { achievementService } from './features/achievements/achievement.service';
import { dailyChallengeService } from './features/daily-challenges/dailyChallenge.service';
import { startContestCron } from './features/contests/contest.cron';
import { startRoomCron } from './features/rooms/room.cron';
import { initRoomsNamespace } from './features/rooms/socket/rooms.namespace';
import { templateService } from './features/rooms/template.service';

// Bootstrap
async function bootstrap() {
  try {
    await connectToMongoDB();

    // Initialize Socket.IO before starting the HTTP server
    const io = initSocketIO(httpServer);
    initRoomsNamespace(io);

    // Initialize static data
    await achievementService.initializeAchievements();
    await templateService.seedSystemTemplates();
    
    // Start cron jobs
    dailyChallengeService.startCron();
    startContestCron(); // Reconcile & watch contest statuses
    startRoomCron();

    httpServer.listen(env.PORT, () => {
      logger.info(`Server is running on port ${env.PORT} in ${env.NODE_ENV} mode`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

bootstrap();

// Graceful shutdown
const shutdown = async () => {
  logger.info('Shutting down gracefully...');
  try {
    const { redisClient } = await import('./config/redis');
    await redisClient.quit();
    logger.info('Redis connection closed.');
    
    // Also disconnect mongoose if it is connected
    if (mongoose.connection.readyState === 1) {
      await mongoose.disconnect();
      logger.info('MongoDB connection closed.');
    }
    
    process.exit(0);
  } catch (error) {
    logger.error('Error during shutdown:', error);
    process.exit(1);
  }
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

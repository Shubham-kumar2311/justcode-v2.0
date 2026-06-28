import { UserStats, IUserStats } from './userStats.model';
import { Problem } from '../problems/problem.model';
import { Cache } from '../../utils/cache';
import mongoose from 'mongoose';
import { logger } from '../../utils/logger';

export class UserStatsService {
  /**
   * Initializes UserStats for a user if it doesn't exist
   */
  public async initializeStats(userId: string | mongoose.Types.ObjectId): Promise<IUserStats> {
    let stats = await UserStats.findOne({ userId });
    if (!stats) {
      stats = new UserStats({ userId });
      await stats.save();
    }
    return stats;
  }

  /**
   * Fetches user stats with caching
   */
  public async getUserStats(userId: string) {
    const cacheKey = `user:stats:${userId}`;
    const cachedData = await Cache.get<any>(cacheKey);
    if (cachedData) {
      return cachedData;
    }

    const stats = await this.initializeStats(userId);
    
    // Also fetch total problems for calculation
    const totalProblems = {
      easy: await Problem.countDocuments({ difficulty: 'Easy' }),
      medium: await Problem.countDocuments({ difficulty: 'Medium' }),
      hard: await Problem.countDocuments({ difficulty: 'Hard' }),
    };

    const result = {
      stats: {
        totalSolved: stats.totalSolved,
        easy: stats.easySolved,
        medium: stats.mediumSolved,
        hard: stats.hardSolved,
        currentStreak: stats.currentStreak,
        maxStreak: stats.maxStreak,
        lastSolveDate: stats.lastSolveDate,
      },
      totalProblems,
    };

    await Cache.set(cacheKey, result, 120); // Cache for 2 minutes
    return result;
  }

  /**
   * Fetches activity heatmap data
   */
  public async getUserActivity(userId: string) {
    const stats = await this.initializeStats(userId);
    
    // We can just return the solveHistory which has {date, count}
    return { activity: stats.solveHistory };
  }

  /**
   * Atomically records a problem solve, updating streaks, history, and counts.
   */
  public async recordSolve(userId: string | mongoose.Types.ObjectId, problemId: string | mongoose.Types.ObjectId, difficulty: string) {
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        let stats = await UserStats.findOne({ userId }).session(session);
        if (!stats) {
          stats = new UserStats({ userId });
        }

        // Only update solved counts if the problem hasn't been solved before
        if (!stats.solvedProblems.includes(problemId as any)) {
          stats.solvedProblems.push(problemId as any);
          stats.totalSolved += 1;
          if (difficulty === 'Easy') stats.easySolved += 1;
          else if (difficulty === 'Medium') stats.mediumSolved += 1;
          else if (difficulty === 'Hard') stats.hardSolved += 1;
        }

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
            // Broken streak, reset if not solved today
            stats.currentStreak = 1;
            stats.lastSolveDate = now;
          }
          // If solved today already (lastDateStr === todayStr), streak remains the same
        } else {
          stats.currentStreak = 1;
          stats.lastSolveDate = now;
        }

        if (stats.currentStreak > stats.maxStreak) {
          stats.maxStreak = stats.currentStreak;
        }

        // Heatmap tracking - enforce uniqueness per date
        const historyIndex = stats.solveHistory.findIndex(h => h.date === todayStr);
        if (historyIndex >= 0) {
          stats.solveHistory[historyIndex].count += 1;
        } else {
          stats.solveHistory.push({ date: todayStr, count: 1 });
        }

        await stats.save({ session });
      });
      
      // Invalidate caches outside transaction
      await Cache.del(`user:stats:${userId.toString()}`);
      await Cache.del(`user:profile:${userId.toString()}`);
      
    } catch (err) {
      logger.error(`Failed to record solve for user ${userId}`, err);
      throw err;
    } finally {
      await session.endSession();
    }
  }
}

export const userStatsService = new UserStatsService();

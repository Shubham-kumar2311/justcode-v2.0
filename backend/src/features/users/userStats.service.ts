import { UserStats, IUserStats } from './userStats.model';
import { Problem } from '../problems/problem.model';
import { Cache } from '../../utils/cache';
import mongoose from 'mongoose';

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
}

export const userStatsService = new UserStatsService();

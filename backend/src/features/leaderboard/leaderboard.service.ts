import { redisClient } from '../../config/redis';
import { User } from '../users/user.model';
import { logger } from '../../utils/logger';

export class LeaderboardService {
  private readonly GLOBAL_KEY = 'leaderboard:global';

  public async updateScore(userId: string, scoreIncrement: number): Promise<void> {
    try {
      await redisClient.zincrby(this.GLOBAL_KEY, scoreIncrement, userId);
    } catch (error) {
      logger.error('Failed to update global leaderboard:', error);
    }
  }

  public async getGlobalLeaderboard(page: number = 1, limit: number = 20) {
    try {
      const start = (page - 1) * limit;
      const end = start + limit - 1;

      // Get user IDs and scores (ZREVRANGE gives descending order)
      const results = await redisClient.zrevrange(this.GLOBAL_KEY, start, end, 'WITHSCORES');
      const totalCount = await redisClient.zcard(this.GLOBAL_KEY);

      const leaderboard = [];
      for (let i = 0; i < results.length; i += 2) {
        const userId = results[i];
        const score = parseInt(results[i + 1], 10);
        
        // Optionally fetch user details from DB to hydrate the response
        const user = await User.findById(userId).select('username avatar') as any;
        
        if (user) {
          leaderboard.push({
            userId,
            username: user.username,
            avatar: user.avatar,
            score,
            rank: start + (i / 2) + 1
          });
        }
      }

      return {
        data: leaderboard,
        pagination: {
          page,
          limit,
          totalCount,
          totalPages: Math.ceil(totalCount / limit)
        }
      };
    } catch (error) {
      logger.error('Failed to fetch global leaderboard:', error);
      throw error;
    }
  }
}

export const leaderboardService = new LeaderboardService();

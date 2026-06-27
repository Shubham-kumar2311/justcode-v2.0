import cron from 'node-cron';
import { DailyChallenge } from './dailyChallenge.model';
import { Problem } from '../problems/problem.model';
import { logger } from '../../utils/logger';

export class DailyChallengeService {
  private difficulties: ('Easy' | 'Medium' | 'Hard')[] = ['Easy', 'Medium', 'Hard'];

  /**
   * Generates a new daily challenge for the given date (YYYY-MM-DD)
   */
  public async generateChallenge(dateStr: string): Promise<void> {
    try {
      // Check if one already exists
      const existing = await DailyChallenge.findOne({ date: dateStr });
      if (existing) return;

      // Determine difficulty (rotating based on days since epoch)
      const epochDay = Math.floor(new Date(dateStr).getTime() / (1000 * 60 * 60 * 24));
      const difficulty = this.difficulties[epochDay % 3];

      // Get all problems of this difficulty
      const problems = await Problem.find({ difficulty, status: 'published' }).select('_id');
      
      if (problems.length === 0) {
        logger.error(`No published problems found for difficulty ${difficulty}`);
        return;
      }

      // We should ideally pick one that hasn't been used recently, but for MVP random is fine
      // Or pseudo-random based on epochDay
      const selectedIndex = epochDay % problems.length;
      const problemId = problems[selectedIndex]._id;

      await DailyChallenge.create({
        date: dateStr,
        problemId,
        difficulty,
      });

      logger.info(`Generated daily challenge for ${dateStr} (Problem: ${problemId})`);
    } catch (error) {
      logger.error('Failed to generate daily challenge', error);
    }
  }

  /**
   * Gets today's daily challenge, creating it if it doesn't exist
   */
  public async getTodayChallenge() {
    const today = new Date().toISOString().split('T')[0];
    let challenge = await DailyChallenge.findOne({ date: today }).populate('problemId', 'id title difficulty frontend_id topics acceptance_rate');
    
    if (!challenge) {
      await this.generateChallenge(today);
      challenge = await DailyChallenge.findOne({ date: today }).populate('problemId', 'id title difficulty frontend_id topics acceptance_rate');
    }

    return challenge;
  }

  /**
   * Starts the cron job (called from server.ts)
   */
  public startCron() {
    // Run at midnight UTC every day
    cron.schedule('0 0 * * *', async () => {
      const today = new Date().toISOString().split('T')[0];
      await this.generateChallenge(today);
    }, {
      timezone: 'UTC'
    });
    
    logger.info('Daily challenge cron job started');
    
    // Also ensure today's challenge is generated on boot
    const today = new Date().toISOString().split('T')[0];
    this.generateChallenge(today);
  }
}

export const dailyChallengeService = new DailyChallengeService();

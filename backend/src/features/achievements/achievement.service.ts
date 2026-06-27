import mongoose from 'mongoose';
import { Achievement, UserAchievement } from './achievement.model';
import { UserStats } from '../users/userStats.model';
import { Submission } from '../submissions/submission.model';
import { logger } from '../../utils/logger';
import { getIO } from '../../config/socket';

export const INITIAL_ACHIEVEMENTS = [
  { key: 'FIRST_SOLVE', title: 'First Blood', description: 'Solve your first problem', icon: 'Zap', criteria: { type: 'solve_count', value: 1 } },
  { key: '10_SOLVES', title: 'Getting Started', description: 'Solve 10 problems', icon: 'Star', criteria: { type: 'solve_count', value: 10 } },
  { key: '50_SOLVES', title: 'Half Century', description: 'Solve 50 problems', icon: 'Award', criteria: { type: 'solve_count', value: 50 } },
  { key: '100_SOLVES', title: 'Century', description: 'Solve 100 problems', icon: 'Crown', criteria: { type: 'solve_count', value: 100 } },
  { key: 'STREAK_7', title: 'Consistent', description: 'Maintain a 7-day solving streak', icon: 'Flame', criteria: { type: 'streak', value: 7 } },
  { key: 'STREAK_30', title: 'Unstoppable', description: 'Maintain a 30-day solving streak', icon: 'Flame', criteria: { type: 'streak', value: 30 } },
  { key: 'FIRST_CONTEST', title: 'Gladiator', description: 'Participate in your first contest', icon: 'Swords', criteria: { type: 'contest', value: 1 } },
  { key: 'POLYGLOT', title: 'Polyglot', description: 'Solve problems in 3 or more languages', icon: 'Globe', criteria: { type: 'languages', value: 3 } },
];

export class AchievementService {
  /**
   * Run once on server startup to ensure achievements exist
   */
  public async initializeAchievements(): Promise<void> {
    try {
      for (const ach of INITIAL_ACHIEVEMENTS) {
        await Achievement.updateOne(
          { key: ach.key },
          { $set: ach },
          { upsert: true }
        );
      }
      logger.info('Achievements initialized successfully');
    } catch (err) {
      logger.error('Failed to initialize achievements:', err);
    }
  }

  /**
   * Checks and grants achievements for a user. Call this asynchronously after ACCEPTED submission.
   */
  public async checkAchievements(userId: string | mongoose.Types.ObjectId): Promise<void> {
    try {
      const stats = await UserStats.findOne({ userId });
      if (!stats) return;

      const userAchievements = await UserAchievement.find({ userId });
      const unlockedKeys = new Set(userAchievements.map(a => a.achievementKey));

      const newUnlocks: string[] = [];

      // Check solve counts
      if (!unlockedKeys.has('FIRST_SOLVE') && stats.totalSolved >= 1) newUnlocks.push('FIRST_SOLVE');
      if (!unlockedKeys.has('10_SOLVES') && stats.totalSolved >= 10) newUnlocks.push('10_SOLVES');
      if (!unlockedKeys.has('50_SOLVES') && stats.totalSolved >= 50) newUnlocks.push('50_SOLVES');
      if (!unlockedKeys.has('100_SOLVES') && stats.totalSolved >= 100) newUnlocks.push('100_SOLVES');

      // Check streaks
      if (!unlockedKeys.has('STREAK_7') && stats.maxStreak >= 7) newUnlocks.push('STREAK_7');
      if (!unlockedKeys.has('STREAK_30') && stats.maxStreak >= 30) newUnlocks.push('STREAK_30');

      // Check Polyglot (distinct languages used in ACCEPTED submissions)
      if (!unlockedKeys.has('POLYGLOT')) {
        const languages = await Submission.distinct('language', { userId, verdict: 'ACCEPTED' });
        if (languages.length >= 3) {
          newUnlocks.push('POLYGLOT');
        }
      }

      // Grant new unlocks
      for (const key of newUnlocks) {
        await UserAchievement.create({ userId, achievementKey: key });
        logger.info(`User ${userId} unlocked achievement: ${key}`);
        
        // Notify via socket
        const achievementDef = INITIAL_ACHIEVEMENTS.find(a => a.key === key);
        if (achievementDef) {
          try {
            getIO().to(`user:${userId.toString()}`).emit('notification', {
              type: 'ACHIEVEMENT_UNLOCKED',
              title: 'Achievement Unlocked!',
              message: `You unlocked: ${achievementDef.title}`,
              data: achievementDef
            });
          } catch (e) {
            // ignore socket errors
          }
        }
      }

    } catch (err) {
      logger.error(`Error checking achievements for user ${userId}`, err);
    }
  }

  /**
   * Get achievements for a user
   */
  public async getUserAchievements(userId: string) {
    const userAch = await UserAchievement.find({ userId }).lean();
    const unlockedMap = new Map(userAch.map(a => [a.achievementKey, a.unlockedAt]));
    
    const achievements = await Achievement.find({}).lean();
    
    return achievements.map(ach => ({
      ...ach,
      unlocked: unlockedMap.has(ach.key),
      unlockedAt: unlockedMap.get(ach.key) || null
    }));
  }
}

export const achievementService = new AchievementService();

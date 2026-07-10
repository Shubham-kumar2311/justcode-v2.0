import { User, IUser } from './user.model';
import { NotFoundError, ConflictError } from '../../shared/errors';
import { authService } from '../auth/auth.service';
import { UpdateProfileInput, UpdateSettingsInput } from './user.validation';

import { Cache } from '../../utils/cache';

export class UserService {
  public async getProfile(userId: string) {
    const cacheKey = `user:profile:${userId}`;
    const cachedData = await Cache.get<any>(cacheKey);
    if (cachedData) {
      return cachedData;
    }

    const user = await User.findById(userId).lean();

    if (!user) {
      throw new NotFoundError('User');
    }

    const { userStatsService } = await import('./userStats.service');
    const { stats, totalProblems } = await userStatsService.getUserStats(userId);
    const { activity } = await userStatsService.getUserActivity(userId);

    const { Submission } = await import('../submissions/submission.model');
    const submissions = await Submission.find({ userId })
      .sort({ submittedAt: -1 })
      .limit(20)
      .populate('problemId', 'title difficulty frontendId slug')
      .select('problemId submittedAt status verdict')
      .lean();

    // Omit sensitive data
    const { password, salt, ...safeUser } = user;

    const result = {
      user: safeUser,
      stats,
      totalProblems,
      activity,
      submissions,
    };

    await Cache.set(cacheKey, result, 120); // Cache for 2 minutes
    return result;
  }

  public async getProfileByUsername(username: string) {
    const user = await User.findOne({
      username: { $regex: new RegExp(`^${username}$`, 'i') },
    }).lean();

    if (!user) {
      throw new NotFoundError('User');
    }

    return this.getProfile(user._id.toString());
  }

  public async getSettings(userId: string) {
    const user = await User.findById(userId).select('settings');
    if (!user) throw new NotFoundError('User not found');
    return user.settings;
  }

  public async updateSettings(userId: string, settingsData: UpdateSettingsInput) {
    const user = await User.findByIdAndUpdate(
      userId,
      { $set: { settings: settingsData } },
      { new: true }
    ).select('settings');
    if (!user) throw new NotFoundError('User not found');
    return user.settings;
  }

  /**
   * Updates user profile details (username, email, password).
   */
  public async updateProfile(userId: string, data: UpdateProfileInput): Promise<IUser> {
    const user = await User.findById(userId);
    if (!user) {
      throw new NotFoundError('User');
    }

    const updates: Partial<IUser> = {};

    if (data.username && data.username !== user.username) {
      const existing = await User.findOne({ username: data.username });
      if (existing) throw new ConflictError('Username is already taken');
      updates.username = data.username;
    }

    if (data.email && data.email !== user.email) {
      const existing = await User.findOne({ email: data.email });
      if (existing) throw new ConflictError('Email is already in use');
      updates.email = data.email;
    }

    if (data.password) {
      updates.password = await authService.hashPassword(data.password);
      updates.salt = undefined; // clear legacy salt if updating password
    }

    if (data.avatar !== undefined) {
      updates.avatar = data.avatar;
    }

    if (data.displayName !== undefined) {
      updates.displayName = data.displayName;
    }

    Object.assign(user, updates);
    await user.save();
    
    // Invalidate cache
    await Cache.del(`user:profile:${userId}`);

    return user;
  }
}

export const userService = new UserService();

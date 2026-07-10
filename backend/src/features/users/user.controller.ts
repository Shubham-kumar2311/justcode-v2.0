import { Request, Response, NextFunction } from 'express';
import { userService } from './user.service';
import { userStatsService } from './userStats.service';
import { achievementService } from '../achievements/achievement.service';

export class UserController {
  public getProfile = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const profileData = await userService.getProfile(req.user!._id);
      
      res.status(200).json({
        success: true,
        ...profileData,
      });
    } catch (error) {
      next(error);
    }
  };

  public getProfileByUsername = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const profileData = await userService.getProfileByUsername(req.params.username);
      
      res.status(200).json({
        success: true,
        ...profileData,
      });
    } catch (error) {
      next(error);
    }
  };

  public updateProfile = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const updatedUser = await userService.updateProfile(req.user!._id, req.body);
      
      res.status(200).json({
        success: true,
        message: 'Profile updated successfully',
        user: {
          _id: updatedUser._id,
          username: updatedUser.username,
          email: updatedUser.email,
          avatar: updatedUser.avatar,
          displayName: updatedUser.displayName,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  public getSettings = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const settings = await userService.getSettings(req.user!._id);
      res.status(200).json({ success: true, data: settings });
    } catch (error) {
      next(error);
    }
  };

  public updateSettings = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const settings = await userService.updateSettings(req.user!._id, req.body);
      res.status(200).json({ success: true, data: settings });
    } catch (error) {
      next(error);
    }
  };

  public getStats = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const stats = await userStatsService.getUserStats(req.params.id);
      res.status(200).json({ success: true, ...stats });
    } catch (error) {
      next(error);
    }
  };

  public getActivity = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const activity = await userStatsService.getUserActivity(req.params.id);
      res.status(200).json({ success: true, ...activity });
    } catch (error) {
      next(error);
    }
  };

  public getAchievements = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const achievements = await achievementService.getUserAchievements(req.params.id);
      res.status(200).json({ success: true, achievements });
    } catch (error) {
      next(error);
    }
  };
}

export const userController = new UserController();

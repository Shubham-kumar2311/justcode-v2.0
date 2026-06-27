import { Request, Response, NextFunction } from 'express';
import { dailyChallengeService } from './dailyChallenge.service';

export class DailyChallengeController {
  public getTodayChallenge = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const challenge = await dailyChallengeService.getTodayChallenge();
      res.status(200).json({ success: true, challenge });
    } catch (error) {
      next(error);
    }
  };
}

export const dailyChallengeController = new DailyChallengeController();

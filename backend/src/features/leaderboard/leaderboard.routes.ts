import { Request, Response, NextFunction, Router } from 'express';
import { leaderboardService } from './leaderboard.service';

export class LeaderboardController {
  public getGlobalLeaderboard = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;

      const result = await leaderboardService.getGlobalLeaderboard(page, limit);
      res.status(200).json({ success: true, ...result });
    } catch (error) {
      next(error);
    }
  };
}

export const leaderboardController = new LeaderboardController();

const router = Router();

router.get('/', leaderboardController.getGlobalLeaderboard);

export { router as leaderboardRoutes };

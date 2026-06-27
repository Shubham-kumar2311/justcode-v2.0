import { Router } from 'express';
import { dailyChallengeController } from './dailyChallenge.controller';

const router = Router();

// GET /api/daily-challenge
router.get('/', dailyChallengeController.getTodayChallenge);

export { router as dailyChallengeRoutes };

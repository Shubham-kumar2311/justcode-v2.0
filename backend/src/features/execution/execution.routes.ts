import { Router } from 'express';
import { executionController } from './execution.controller';
import { validate } from '../../middleware/validate.middleware';
import { runCodeSchema, runFreeformSchema } from './execution.validation';
import { authMiddleware } from '../../middleware/auth.middleware';

import { executionLimiter } from '../../middleware/rateLimiter.middleware';

const router = Router();

// Running code is stateless, so authentication is optional (authMiddleware parses token but doesn't block)
router.post('/run', executionLimiter, validate(runCodeSchema), authMiddleware, executionController.runCode);
router.post('/run-freeform', executionLimiter, validate(runFreeformSchema), authMiddleware, executionController.runFreeformCode);

export { router as executionRoutes };


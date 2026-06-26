import { Router } from 'express';
import { submissionController } from './submission.controller';
import { validate } from '../../middleware/validate.middleware';
import { requireAuth } from '../../middleware/requireAuth.middleware';
import { submitCodeSchema, submissionHistoryQuerySchema } from './submission.validation';

import { submissionLimiter } from '../../middleware/rateLimiter.middleware';

const router = Router();

// Submissions always require authentication
router.use(requireAuth);

router.post('/submit', submissionLimiter, validate(submitCodeSchema), submissionController.submitCode);
router.get('/history', validate(submissionHistoryQuerySchema, 'query'), submissionController.getHistory);

// Get submission by ID (polling fallback)
router.get('/:id', submissionController.getSubmission);

// Get detailed submission result with per-testcase data
router.get('/:id/result', submissionController.getSubmissionResult);

export { router as submissionRoutes };

import { Router } from 'express';
import { problemController } from './problem.controller';
import { validate } from '../../middleware/validate.middleware';
import { problemListQuerySchema, problemMetadataSchema } from './problem.validation';
import { objectIdParamSchema } from '../../shared/validators/objectId.validator';
import { authMiddleware } from '../../middleware/auth.middleware';
import { requireAuth } from '../../middleware/requireAuth.middleware';
import { requirePermission } from '../../middleware/requirePermission.middleware';
import { Permission } from '../../shared/constants/permissions';
import { submissionController } from '../submissions/submission.controller';
import { submissionHistoryQuerySchema } from '../submissions/submission.validation';
import { discussionController } from '../discussions/discussion.controller';

const router = Router();

// Routes use authMiddleware (optional auth) to determine if user is logged in
router.get('/', validate(problemListQuerySchema, 'query'), authMiddleware, problemController.getProblems);
router.get('/:id', validate(objectIdParamSchema, 'params'), authMiddleware, problemController.getProblemById);

// Task 110: GET /api/problems/:id/submissions — admin or own submissions
router.get(
  '/:id/submissions',
  requireAuth,
  validate(submissionHistoryQuerySchema, 'query'),
  submissionController.getProblemSubmissions
);

// Admin Routes (Problem CRUD)
router.post('/', requireAuth, requirePermission(Permission.MANAGE_PROBLEMS), problemController.createProblem);
router.put('/:id', requireAuth, requirePermission(Permission.MANAGE_PROBLEMS), validate(objectIdParamSchema, 'params'), problemController.updateProblem);
router.delete('/:id', requireAuth, requirePermission(Permission.MANAGE_PROBLEMS), validate(objectIdParamSchema, 'params'), problemController.deleteProblem);

// Admin Routes (Testcase CRUD)
router.get('/:id/testcases', requireAuth, requirePermission(Permission.MANAGE_PROBLEMS), validate(objectIdParamSchema, 'params'), problemController.getTestcases);
router.post('/:id/testcases', requireAuth, requirePermission(Permission.MANAGE_PROBLEMS), validate(objectIdParamSchema, 'params'), problemController.createTestcase);
router.put('/:id/testcases/:testcaseId', requireAuth, requirePermission(Permission.MANAGE_PROBLEMS), problemController.updateTestcase);
router.delete('/:id/testcases/:testcaseId', requireAuth, requirePermission(Permission.MANAGE_PROBLEMS), problemController.deleteTestcase);

// Admin Route — Execution Metadata
router.put(
  '/:id/metadata',
  requireAuth,
  requirePermission(Permission.MANAGE_PROBLEMS),
  validate(objectIdParamSchema, 'params'),
  validate(problemMetadataSchema, 'body'),
  problemController.upsertMetadata
);

// DISCUSSIONS
router.get('/:problemId/discussions', discussionController.getProblemDiscussions);
router.post('/:problemId/discussions', requireAuth, discussionController.createDiscussion);

export { router as problemRoutes };

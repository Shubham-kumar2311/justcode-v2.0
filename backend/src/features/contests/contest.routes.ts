import { Router } from 'express';
import { contestController } from './contest.controller';
import { requireAuth } from '../../middleware/requireAuth.middleware';
import { requirePermission } from '../../middleware/requirePermission.middleware';
import { validate } from '../../middleware/validate.middleware';
import { objectIdParamSchema } from '../../shared/validators/objectId.validator';
import { Permission } from '../../shared/constants/permissions';

const router = Router();

// ─── Public Routes ──────────────────────────────────────────────────────────
router.get('/', contestController.getContests);
router.get('/:id', validate(objectIdParamSchema, 'params'), contestController.getContest);
router.get('/:id/leaderboard', validate(objectIdParamSchema, 'params'), contestController.getLeaderboard);

// ─── Authenticated Routes ────────────────────────────────────────────────────
router.get(
  '/:id/my-registration',
  requireAuth,
  validate(objectIdParamSchema, 'params'),
  contestController.getMyRegistration
);
router.post(
  '/:id/register',
  requireAuth,
  validate(objectIdParamSchema, 'params'),
  contestController.registerForContest
);
router.post(
  '/:id/submit',
  requireAuth,
  validate(objectIdParamSchema, 'params'),
  contestController.submitContestProblem
);
router.get(
  '/:id/registrations',
  requireAuth,
  validate(objectIdParamSchema, 'params'),
  contestController.getRegistrations
);
router.get(
  '/:id/submissions',
  requireAuth,
  validate(objectIdParamSchema, 'params'),
  contestController.getContestSubmissions
);

// ─── Admin-Only Routes ───────────────────────────────────────────────────────
router.get(
  '/:id/analytics',
  requireAuth,
  requirePermission(Permission.MANAGE_CONTESTS),
  validate(objectIdParamSchema, 'params'),
  contestController.getContestAnalytics
);
router.post(
  '/',
  requireAuth,
  requirePermission(Permission.MANAGE_CONTESTS),
  contestController.createContest
);
router.put(
  '/:id',
  requireAuth,
  requirePermission(Permission.MANAGE_CONTESTS),
  validate(objectIdParamSchema, 'params'),
  contestController.updateContest
);
router.delete(
  '/:id',
  requireAuth,
  requirePermission(Permission.MANAGE_CONTESTS),
  validate(objectIdParamSchema, 'params'),
  contestController.deleteContest
);

export { router as contestRoutes };

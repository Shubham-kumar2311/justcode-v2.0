import { Router } from 'express';
import { userController } from './user.controller';
import { validate } from '../../middleware/validate.middleware';
import { requireAuth } from '../../middleware/requireAuth.middleware';
import { updateProfileSchema, updateSettingsSchema } from './user.validation';
import { submissionController } from '../submissions/submission.controller';
import { submissionHistoryQuerySchema } from '../submissions/submission.validation';
import { objectIdParamSchema } from '../../shared/validators/objectId.validator';

const router = Router();

// ================= PUBLIC ROUTES =================
// Anyone can view a user's dashboard by username
router.get('/profile/:username', userController.getProfileByUsername);

// Public user stats, activity, achievements, submissions
router.get(
  '/:id/submissions',
  validate(submissionHistoryQuerySchema, 'query'),
  submissionController.getUserSubmissions
);

router.get(
  '/:id/stats',
  validate(objectIdParamSchema, 'params'),
  userController.getStats
);

router.get(
  '/:id/activity',
  validate(objectIdParamSchema, 'params'),
  userController.getActivity
);

router.get(
  '/:id/achievements',
  validate(objectIdParamSchema, 'params'),
  userController.getAchievements
);

// ================= AUTHENTICATED ROUTES =================
router.use(requireAuth);

router.get('/profile', userController.getProfile);
router.put('/profile', validate(updateProfileSchema), userController.updateProfile);

router.get('/settings', userController.getSettings);
router.put('/settings', validate(updateSettingsSchema), userController.updateSettings);

export { router as userRoutes };

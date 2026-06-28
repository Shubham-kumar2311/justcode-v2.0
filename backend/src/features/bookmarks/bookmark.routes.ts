import { Router } from 'express';
import { requireAuth } from '../../middleware/requireAuth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { bookmarkController } from './bookmark.controller';
import { paginationSchema } from '../../shared/validators/pagination.validator';

const router = Router();
router.use(requireAuth);

router.post('/:problemId', bookmarkController.toggleBookmark);
router.get('/', validate(paginationSchema, 'query'), bookmarkController.getUserBookmarks);
router.get('/:problemId', bookmarkController.isBookmarked);

export { router as bookmarkRoutes };

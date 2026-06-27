import { Router, Request, Response, NextFunction } from 'express';
import { requireAuth } from '../../middleware/requireAuth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { bookmarkService } from './savedcode-bookmark.service';
import { paginationSchema } from '../../shared/validators/pagination.validator';

const router = Router();
router.use(requireAuth);

/**
 * POST /api/bookmarks/:problemId
 * Toggle bookmark for a problem (creates if not exists, deletes if exists).
 */
router.post(
  '/:problemId',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await bookmarkService.toggleBookmark(
        req.user!._id,
        req.params.problemId
      );
      res.status(200).json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/bookmarks
 * Get all bookmarks for the current user, with problem details.
 */
router.get(
  '/',
  validate(paginationSchema, 'query'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page = 1, limit = 20 } = req.query as any;
      const result = await bookmarkService.getUserBookmarks(
        req.user!._id,
        Number(page),
        Number(limit)
      );
      res.status(200).json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/bookmarks/:problemId
 * Check if a specific problem is bookmarked.
 */
router.get(
  '/:problemId',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const bookmarked = await bookmarkService.isBookmarked(
        req.user!._id,
        req.params.problemId
      );
      res.status(200).json({ success: true, bookmarked });
    } catch (err) {
      next(err);
    }
  }
);

export { router as bookmarkRoutes };

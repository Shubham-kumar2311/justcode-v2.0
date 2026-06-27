import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { validate } from '../../middleware/validate.middleware';
import { searchService } from './search.service';

const router = Router();

const searchQuerySchema = z.object({
  q: z.string().min(1, 'Query must not be empty'),
  limit: z.coerce.number().min(1).max(50).optional().default(10),
});

const autocompleteQuerySchema = z.object({
  q: z.string().min(1, 'Query must not be empty'),
});

/**
 * GET /api/search?q=twosum
 * Returns ranked problem results.
 */
router.get(
  '/',
  validate(searchQuerySchema, 'query'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { q, limit } = req.query as { q: string; limit?: string };
      const results = await searchService.search(q, limit ? parseInt(limit, 10) : 10);
      res.status(200).json({ success: true, results, total: results.length });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/search/autocomplete?q=two
 * Returns up to 5 autocomplete suggestions (problems, topics, companies).
 */
router.get(
  '/autocomplete',
  validate(autocompleteQuerySchema, 'query'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { q } = req.query as { q: string };
      const suggestions = await searchService.autocomplete(q);
      res.status(200).json({ success: true, suggestions });
    } catch (err) {
      next(err);
    }
  }
);

export { router as searchRoutes };

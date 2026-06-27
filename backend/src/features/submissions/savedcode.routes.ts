import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { requireAuth } from '../../middleware/requireAuth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { savedCodeService, bookmarkService } from './savedcode-bookmark.service';
import { SUPPORTED_LANGUAGES } from '../../shared/constants/languages';
import { objectIdParamSchema } from '../../shared/validators/objectId.validator';
import { paginationSchema } from '../../shared/validators/pagination.validator';

const router = Router();
router.use(requireAuth);

// ─── Saved Code ───────────────────────────────────────────────────────────────

const saveCodeSchema = z.object({
  problemId: z.string().min(1),
  language: z.string().refine((v) => SUPPORTED_LANGUAGES.includes(v), {
    message: `Language must be one of: ${SUPPORTED_LANGUAGES.join(', ')}`,
  }),
  code: z.string(),
});

const getSavedCodeQuerySchema = z.object({
  language: z.string().optional(),
});

/**
 * POST /api/saved-code
 * Upsert code draft for a problem/language.
 */
router.post(
  '/',
  validate(saveCodeSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { problemId, language, code } = req.body;
      const saved = await savedCodeService.saveCode(req.user!._id, problemId, language, code);
      res.status(200).json({ success: true, savedCode: saved });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/saved-code/:problemId
 * Get saved code for a problem (optionally filtered by language).
 */
router.get(
  '/:problemId',
  validate(getSavedCodeQuerySchema, 'query'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { language } = req.query as { language?: string };
      const result = await savedCodeService.getSavedCode(
        req.user!._id,
        req.params.problemId,
        language
      );
      res.status(200).json({ success: true, savedCode: result });
    } catch (err) {
      next(err);
    }
  }
);

export { router as savedCodeRoutes };

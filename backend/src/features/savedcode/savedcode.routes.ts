import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../../middleware/requireAuth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { savedCodeController } from './savedcode.controller';
import { SUPPORTED_LANGUAGES } from '../../shared/constants/languages';

const router = Router();
router.use(requireAuth);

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

router.post('/', validate(saveCodeSchema), savedCodeController.saveCode);
router.get('/:problemId', validate(getSavedCodeQuerySchema, 'query'), savedCodeController.getSavedCode);

export { router as savedCodeRoutes };

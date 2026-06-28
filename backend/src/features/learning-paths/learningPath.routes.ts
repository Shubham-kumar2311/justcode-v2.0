import { Request, Response, NextFunction } from 'express';
import { LearningPath } from './learningPath.model';
import { NotFoundError } from '../../shared/errors';
import { Router } from 'express';
import { validate } from '../../middleware/validate.middleware';
import { objectIdParamSchema } from '../../shared/validators/objectId.validator';
import { requireAuth } from '../../middleware/requireAuth.middleware';
import { requirePermission } from '../../middleware/requirePermission.middleware';
import { Permission } from '../../shared/constants/permissions';

export class LearningPathController {
  public getLearningPaths = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const paths = await LearningPath.find().sort({ createdAt: -1 });
      res.status(200).json({ success: true, data: paths });
    } catch (error) {
      next(error);
    }
  };

  public getLearningPath = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const path = await LearningPath.findById(req.params.id).populate('stages.problemIds', 'title difficulty frontend_id topics acceptance_rate');
      if (!path) throw new NotFoundError('Learning path not found');
      res.status(200).json({ success: true, data: path });
    } catch (error) {
      next(error);
    }
  };

  public createLearningPath = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const payload = req.body;
      
      // Auto-generate slug if not provided
      if (!payload.slug && payload.title) {
        payload.slug = payload.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      }
      
      // Auto-assign order to stages if not provided
      if (payload.stages && Array.isArray(payload.stages)) {
        payload.stages = payload.stages.map((stage: any, index: number) => ({
          ...stage,
          order: typeof stage.order === 'number' ? stage.order : index + 1
        }));
      }

      const path = await LearningPath.create(payload);
      res.status(201).json({ success: true, data: path });
    } catch (error) {
      next(error);
    }
  };
}

export const learningPathController = new LearningPathController();

const router = Router();

router.get('/', learningPathController.getLearningPaths);
router.get('/:id', validate(objectIdParamSchema, 'params'), learningPathController.getLearningPath);

// Admin only routes for MVP
router.post('/', requireAuth, requirePermission(Permission.MANAGE_PROBLEMS), learningPathController.createLearningPath);

export { router as learningPathRoutes };

import { Router } from 'express';
import { discussionController } from './discussion.controller';
import { requireAuth } from '../../middleware/requireAuth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { objectIdParamSchema } from '../../shared/validators/objectId.validator';

const router = Router();

// We'll mount this router at /api/discussions and also add problem-specific routes in problem.routes.ts

router.get('/:id', validate(objectIdParamSchema, 'params'), discussionController.getDiscussion);
router.delete('/:id', requireAuth, validate(objectIdParamSchema, 'params'), discussionController.deleteDiscussion);
router.post('/:id/vote', requireAuth, validate(objectIdParamSchema, 'params'), discussionController.voteDiscussion);

router.get('/:id/comments', validate(objectIdParamSchema, 'params'), discussionController.getDiscussionComments);
router.post('/:id/comments', requireAuth, validate(objectIdParamSchema, 'params'), discussionController.createComment);

// For comment votes, the path param is commentId
// So we need a separate mount or a specific route
router.post('/comments/:commentId/vote', requireAuth, discussionController.voteComment);
router.delete('/comments/:commentId', requireAuth, discussionController.deleteComment);

export { router as discussionRoutes };

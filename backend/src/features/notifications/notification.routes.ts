import { Router } from 'express';
import { notificationController } from './notification.controller';
import { requireAuth } from '../../middleware/requireAuth.middleware';

const router = Router();

router.use(requireAuth);

router.get('/', notificationController.getNotifications);
router.put('/read-all', notificationController.markAllAsRead);
router.put('/:id/read', notificationController.markAsRead);
router.put('/:id/unread', notificationController.markAsUnread);

export { router as notificationRoutes };

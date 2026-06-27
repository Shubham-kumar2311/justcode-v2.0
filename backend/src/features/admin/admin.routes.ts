import { Router } from 'express';
import { adminController } from './admin.controller';
import { requireAuth } from '../../middleware/requireAuth.middleware';
import { requireRole } from '../../middleware/requireRole.middleware';

const router = Router();

// Protect all admin routes
router.use(requireAuth, requireRole('admin'));

router.get('/audit-logs', adminController.getAuditLogs);
router.get('/overview', adminController.getOverviewStats);

router.get('/users', adminController.getUsers);
router.put('/users/:id/role', adminController.updateUserRole);
router.put('/users/:id/ban', adminController.toggleUserBan);

export { router as adminRoutes };

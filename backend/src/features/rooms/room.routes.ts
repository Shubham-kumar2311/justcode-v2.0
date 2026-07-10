import { Router } from 'express';
import { roomController } from './room.controller';
import { requireAuth } from '../../middleware/requireAuth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { objectIdParamSchema } from '../../shared/validators/objectId.validator';
import {
  createRoomSchema,
  updateSettingsSchema,
  paginationSchema,
  playbackEventsQuerySchema,
  compareSnapshotsQuerySchema,
  createTemplateSchema,
} from './room.validation';

const router = Router();

// Templates (Public-ish)
router.get('/templates', roomController.listTemplates);
router.get('/templates/:id', validate(objectIdParamSchema, 'params'), roomController.getTemplate);

// Public Rooms
router.get('/', validate(paginationSchema, 'query'), roomController.listPublicRooms);
router.get('/:id', validate(objectIdParamSchema, 'params'), roomController.getRoom);

// Require Auth for all below
router.use(requireAuth);

router.post('/templates', validate(createTemplateSchema), roomController.createTemplate);

// Room CRUD
router.post('/', validate(createRoomSchema), roomController.createRoom);
router.patch('/:id/settings', validate(objectIdParamSchema, 'params'), validate(updateSettingsSchema), roomController.updateSettings);

// Participation
router.post('/join-by-code', roomController.joinRoomByCode);
router.post('/:id/join', validate(objectIdParamSchema, 'params'), roomController.joinRoomById);
router.post('/:id/leave', validate(objectIdParamSchema, 'params'), roomController.leaveRoom);

// Host Controls
router.post('/:id/approve/:userId', validate(objectIdParamSchema, 'params'), roomController.approveParticipant);
router.post('/:id/reject/:userId', validate(objectIdParamSchema, 'params'), roomController.rejectParticipant);
router.post('/:id/promote/:userId', validate(objectIdParamSchema, 'params'), roomController.promoteParticipant);
router.post('/:id/transfer-host/:userId', validate(objectIdParamSchema, 'params'), roomController.transferHost);
router.post('/:id/revoke-invite', validate(objectIdParamSchema, 'params'), roomController.revokeInvite);
router.post('/:id/regenerate-invite', validate(objectIdParamSchema, 'params'), roomController.regenerateInvite);

// Snapshots
router.get('/:id/snapshots', validate(objectIdParamSchema, 'params'), validate(paginationSchema, 'query'), roomController.listSnapshots);
router.post('/:id/snapshots', validate(objectIdParamSchema, 'params'), roomController.createSnapshot);
router.get('/:id/snapshots/compare', validate(objectIdParamSchema, 'params'), validate(compareSnapshotsQuerySchema, 'query'), roomController.compareSnapshots);
router.get('/:id/snapshots/:snapshotId', validate(objectIdParamSchema, 'params'), roomController.getSnapshot);

// Playback
router.get('/:id/playback', validate(objectIdParamSchema, 'params'), roomController.getPlaybackManifest);
router.get('/:id/playback/events', validate(objectIdParamSchema, 'params'), validate(playbackEventsQuerySchema, 'query'), roomController.getPlaybackEvents);

// Contest
router.get('/:id/analytics', validate(objectIdParamSchema, 'params'), roomController.getContestAnalytics);
router.get('/:id/leaderboard/:problemId', validate(objectIdParamSchema, 'params'), roomController.getPerProblemLeaderboard);
router.post('/:id/problems/:problemId/unlock-editorial', validate(objectIdParamSchema, 'params'), roomController.unlockEditorial);

export { router as roomRoutes };

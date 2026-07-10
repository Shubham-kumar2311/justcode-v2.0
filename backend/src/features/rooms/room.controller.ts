import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { roomService } from './room.service';
import { snapshotService } from './snapshot.service';
import { playbackService } from './playback.service';
import { templateService } from './template.service';
import { roomContestService } from './roomContest.service';
import { scoringService } from './scoring.service';

export class RoomController {
  // Rooms
  public createRoom = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const room = await roomService.createRoom(new mongoose.Types.ObjectId(req.user!._id), req.body);
      res.status(201).json({ success: true, data: room });
    } catch (error) { next(error); }
  };

  public getRoom = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const room = await roomService.getRoom(req.params.id);
      res.status(200).json({ success: true, data: room });
    } catch (error) { next(error); }
  };

  public listPublicRooms = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page = 1, limit = 20 } = req.query as any;
      const data = await roomService.listPublicRooms(page, limit);
      res.status(200).json({ success: true, data });
    } catch (error) { next(error); }
  };

  public updateSettings = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const room = await roomService.updateSettings(req.params.id, new mongoose.Types.ObjectId(req.user!._id), req.body);
      res.status(200).json({ success: true, data: room });
    } catch (error) { next(error); }
  };

  // Participation
  public joinRoomById = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const room = await roomService.joinRoom(new mongoose.Types.ObjectId(req.user!._id), req.params.id);
      res.status(200).json({ success: true, data: room });
    } catch (error) { next(error); }
  };

  public joinRoomByCode = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { inviteCode } = req.body;
      const room = await roomService.joinRoom(new mongoose.Types.ObjectId(req.user!._id), inviteCode);
      res.status(200).json({ success: true, data: room });
    } catch (error) { next(error); }
  };

  public leaveRoom = async (req: Request, res: Response, next: NextFunction) => {
    try {
      await roomService.leaveRoom(new mongoose.Types.ObjectId(req.user!._id), req.params.id);
      res.status(200).json({ success: true });
    } catch (error) { next(error); }
  };

  // Host Controls
  public approveParticipant = async (req: Request, res: Response, next: NextFunction) => {
    try {
      await roomService.approveParticipant(req.params.id, new mongoose.Types.ObjectId(req.user!._id), req.params.userId);
      res.status(200).json({ success: true });
    } catch (error) { next(error); }
  };

  public rejectParticipant = async (req: Request, res: Response, next: NextFunction) => {
    try {
      await roomService.rejectParticipant(req.params.id, new mongoose.Types.ObjectId(req.user!._id), req.params.userId);
      res.status(200).json({ success: true });
    } catch (error) { next(error); }
  };

  public promoteParticipant = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { newRole } = req.body; // 'participant' | 'spectator'
      await roomService.promoteParticipant(req.params.id, new mongoose.Types.ObjectId(req.user!._id), req.params.userId, newRole);
      res.status(200).json({ success: true });
    } catch (error) { next(error); }
  };

  public transferHost = async (req: Request, res: Response, next: NextFunction) => {
    try {
      await roomService.transferHost(req.params.id, new mongoose.Types.ObjectId(req.user!._id), req.params.userId);
      res.status(200).json({ success: true });
    } catch (error) { next(error); }
  };

  public regenerateInvite = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const inviteCode = await roomService.regenerateInviteCode(req.params.id, new mongoose.Types.ObjectId(req.user!._id));
      res.status(200).json({ success: true, inviteCode });
    } catch (error) { next(error); }
  };

  public revokeInvite = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const inviteCode = await roomService.revokeInviteCode(req.params.id, new mongoose.Types.ObjectId(req.user!._id));
      res.status(200).json({ success: true, inviteCode });
    } catch (error) { next(error); }
  };

  // Snapshots
  public listSnapshots = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page = 1, limit = 20 } = req.query as any;
      const data = await snapshotService.listSnapshots(req.params.id, page, limit);
      res.status(200).json({ success: true, data });
    } catch (error) { next(error); }
  };

  public createSnapshot = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { content, language, label } = req.body;
      const data = await snapshotService.createSnapshot(
        new mongoose.Types.ObjectId(req.params.id),
        'manual',
        content,
        language,
        undefined,
        new mongoose.Types.ObjectId(req.user!._id),
        label
      );
      res.status(201).json({ success: true, data });
    } catch (error) { next(error); }
  };

  public getSnapshot = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await snapshotService.getSnapshot(req.params.snapshotId);
      res.status(200).json({ success: true, data });
    } catch (error) { next(error); }
  };

  public compareSnapshots = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { snapshotIdA, snapshotIdB } = req.query as any;
      const data = await snapshotService.getSnapshotsForCompare(snapshotIdA, snapshotIdB);
      res.status(200).json({ success: true, data });
    } catch (error) { next(error); }
  };

  // Playback
  public getPlaybackManifest = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await playbackService.getPlaybackManifest(req.params.id);
      res.status(200).json({ success: true, data });
    } catch (error) { next(error); }
  };

  public getPlaybackEvents = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { fromOffsetMs, toOffsetMs, limit = 1000 } = req.query as any;
      const data = await playbackService.getPlaybackEvents(req.params.id, fromOffsetMs, toOffsetMs, limit);
      res.status(200).json({ success: true, data });
    } catch (error) { next(error); }
  };

  // Contest Specific
  public getContestAnalytics = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await roomContestService.getContestAnalytics(req.params.id);
      res.status(200).json({ success: true, data });
    } catch (error) { next(error); }
  };

  public getPerProblemLeaderboard = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await roomContestService.getPerProblemLeaderboard(req.params.id, req.params.problemId);
      res.status(200).json({ success: true, data });
    } catch (error) { next(error); }
  };

  public unlockEditorial = async (req: Request, res: Response, next: NextFunction) => {
    try {
      await roomContestService.unlockEditorial(req.params.id, req.params.problemId, new mongoose.Types.ObjectId(req.user!._id));
      res.status(200).json({ success: true });
    } catch (error) { next(error); }
  };

  // Templates
  public listTemplates = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await templateService.listTemplates();
      res.status(200).json({ success: true, data });
    } catch (error) { next(error); }
  };

  public createTemplate = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await templateService.createTemplate(new mongoose.Types.ObjectId(req.user!._id), req.body);
      res.status(201).json({ success: true, data });
    } catch (error) { next(error); }
  };

  public getTemplate = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await templateService.getTemplate(req.params.id);
      res.status(200).json({ success: true, data });
    } catch (error) { next(error); }
  };
}

export const roomController = new RoomController();

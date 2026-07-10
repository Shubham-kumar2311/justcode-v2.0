import mongoose from 'mongoose';
import { nanoid } from 'nanoid';
import { CodingRoom, ICodingRoom, RoomSettings } from './models/codingRoom.model';
import { RoomParticipant, IRoomParticipant } from './models/roomParticipant.model';
import { RoomActivityLog } from './models/roomActivityLog.model';
import { RoomTemplate } from './models/roomTemplate.model';
import { AppError, ForbiddenError, NotFoundError } from '../../shared/errors';

export class RoomService {
  private generateInviteCode(): string {
    return nanoid(6);
  }

  public async createRoom(userId: mongoose.Types.ObjectId, dto: any): Promise<ICodingRoom> {
    const inviteCode = this.generateInviteCode();
    
    // Base default settings
    let finalSettings: Partial<RoomSettings> = {
      allowSpectators: true,
      requireHostApprovalToJoin: false,
      allowInviteLinks: true,
      maxParticipants: 10,
      allowChat: true,
      allowCodeExecution: true,
      allowSubmission: true,
      spectatorCanChat: false,
      spectatorCanSeeCode: true,
      freezeEditor: false,
      autoStart: false,
      maxExecutionPerMinute: 10,
      maxChatMessagesPerMinute: 30,
      maxSubmissionsPerMinute: 5,
      enableSnapshots: true,
      snapshotIntervalMinutes: 5,
      enablePlayback: false,
      penaltyPerWA: 20,
      codeforcesMaxScore: 1000,
      enableEditorialAfterEnd: false,
      virtualParticipation: false,
    };

    // If template is provided, merge its settings
    if (dto.templateId) {
      const template = await RoomTemplate.findById(dto.templateId);
      if (template) {
        finalSettings = { ...finalSettings, ...template.defaultSettings };
        dto.mode = template.mode; // Template overrides mode
      }
    }

    // Merge explicitly provided settings
    if (dto.settings) {
      finalSettings = { ...finalSettings, ...dto.settings };
    }

    const room = await CodingRoom.create({
      ...dto,
      settings: finalSettings,
      createdBy: userId,
      inviteCode,
      status: 'waiting',
    });

    await RoomParticipant.create({
      roomId: room._id,
      userId,
      role: 'host',
      isOnline: false,
      approvalStatus: 'approved',
    });

    await this.logActivity(room._id, 'room-created', userId);

    return room;
  }

  public async getRoom(roomId: string | mongoose.Types.ObjectId): Promise<ICodingRoom> {
    const room = await CodingRoom.findById(roomId).populate('problemIds');
    if (!room) throw new NotFoundError('Room not found');
    return room;
  }

  public async listPublicRooms(page: number = 1, limit: number = 20) {
    const skip = (page - 1) * limit;
    const rooms = await CodingRoom.find({ visibility: 'public', status: { $in: ['waiting', 'active'] } })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('createdBy', 'username avatar');
    
    const count = await CodingRoom.countDocuments({ visibility: 'public', status: { $in: ['waiting', 'active'] } });
    
    return { rooms, total: count, page, totalPages: Math.ceil(count / limit) };
  }

  public async joinRoom(userId: mongoose.Types.ObjectId, roomIdOrCode: string): Promise<ICodingRoom> {
    let room = await CodingRoom.findById(roomIdOrCode).catch(() => null);
    if (!room) {
      room = await CodingRoom.findOne({ inviteCode: roomIdOrCode });
    }

    if (!room) throw new NotFoundError('Room not found');
    if (room.status === 'ended' && !room.settings.virtualParticipation) {
      throw new AppError('Room has ended', 400);
    }

    const isHost = room.createdBy.equals(userId);
    let participant = await RoomParticipant.findOne({ roomId: room._id, userId });

    if (!participant) {
      // Check limits
      const participantCount = await RoomParticipant.countDocuments({ roomId: room._id, role: { $ne: 'spectator' } });
      if (participantCount >= room.settings.maxParticipants) {
        throw new AppError('Room is full', 400);
      }

      participant = await RoomParticipant.create({
        roomId: room._id,
        userId,
        role: isHost ? 'host' : 'participant',
        approvalStatus: isHost || !room.settings.requireHostApprovalToJoin ? 'approved' : 'pending',
      });
      await this.logActivity(room._id, 'user-joined', userId);
    } else {
      participant.lastSeenAt = new Date();
      await participant.save();
    }

    return room;
  }

  public async leaveRoom(userId: mongoose.Types.ObjectId, roomId: string | mongoose.Types.ObjectId): Promise<void> {
    const participant = await RoomParticipant.findOne({ roomId, userId });
    if (!participant) return;

    participant.leftAt = new Date();
    participant.isOnline = false;
    participant.presenceState = 'offline';
    await participant.save();

    await this.logActivity(participant.roomId, 'user-left', userId);

    if (participant.role === 'host') {
      await this.transferHostOnDisconnect(participant.roomId, userId);
    }
  }

  public async approveParticipant(roomId: string, hostId: mongoose.Types.ObjectId, targetUserId: string): Promise<void> {
    await this.verifyHost(roomId, hostId);
    const participant = await RoomParticipant.findOne({ roomId, userId: targetUserId });
    if (!participant) throw new NotFoundError('Participant not found');

    participant.approvalStatus = 'approved';
    await participant.save();
    await this.logActivity(participant.roomId, 'user-approved', hostId, { targetUserId });
  }

  public async rejectParticipant(roomId: string, hostId: mongoose.Types.ObjectId, targetUserId: string): Promise<void> {
    await this.verifyHost(roomId, hostId);
    const participant = await RoomParticipant.findOne({ roomId, userId: targetUserId });
    if (!participant) throw new NotFoundError('Participant not found');

    participant.approvalStatus = 'rejected';
    await participant.save();
    await this.logActivity(participant.roomId, 'user-rejected', hostId, { targetUserId });
  }

  public async transferHost(roomId: string, currentHostId: mongoose.Types.ObjectId, newHostId: string): Promise<void> {
    await this.verifyHost(roomId, currentHostId);
    
    const newHost = await RoomParticipant.findOne({ roomId, userId: newHostId, approvalStatus: 'approved' });
    if (!newHost) throw new NotFoundError('New host not found in room');

    const currentHost = await RoomParticipant.findOne({ roomId, userId: currentHostId });
    if (currentHost) {
      currentHost.role = 'participant';
      await currentHost.save();
    }

    newHost.role = 'host';
    await newHost.save();

    await this.logActivity(newHost.roomId, 'host-transferred', currentHostId, { newHostId });
  }

  public async transferHostOnDisconnect(roomId: mongoose.Types.ObjectId, disconnectedHostId: mongoose.Types.ObjectId): Promise<string | null> {
    const oldestParticipant = await RoomParticipant.findOne({
      roomId,
      userId: { $ne: disconnectedHostId },
      isOnline: true,
      approvalStatus: 'approved',
    }).sort({ joinedAt: 1 });

    if (oldestParticipant) {
      oldestParticipant.role = 'host';
      await oldestParticipant.save();

      const oldHost = await RoomParticipant.findOne({ roomId, userId: disconnectedHostId });
      if (oldHost) {
        oldHost.role = 'participant';
        await oldHost.save();
      }
      
      await this.logActivity(roomId, 'host-transferred', disconnectedHostId, { newHostId: oldestParticipant.userId.toString(), reason: 'disconnect' });
      return oldestParticipant.userId.toString();
    }
    return null; // Room becomes host-less if nobody else is online.
  }

  public async promoteParticipant(roomId: string, hostId: mongoose.Types.ObjectId, targetUserId: string, newRole: 'participant' | 'spectator'): Promise<void> {
    await this.verifyHost(roomId, hostId);
    const participant = await RoomParticipant.findOne({ roomId, userId: targetUserId });
    if (!participant) throw new NotFoundError('Participant not found');

    participant.role = newRole;
    await participant.save();
    await this.logActivity(participant.roomId, 'role-changed', hostId, { targetUserId, newRole });
  }

  public async updateSettings(roomId: string, hostId: mongoose.Types.ObjectId, patch: Partial<RoomSettings>): Promise<ICodingRoom> {
    await this.verifyHost(roomId, hostId);
    
    const room = await CodingRoom.findById(roomId);
    if (!room) throw new NotFoundError('Room not found');

    room.settings = { ...room.settings, ...patch } as RoomSettings;
    await room.save();
    await this.logActivity(room._id, 'settings-changed', hostId, patch);

    return room;
  }

  public async regenerateInviteCode(roomId: string, hostId: mongoose.Types.ObjectId): Promise<string> {
    await this.verifyHost(roomId, hostId);
    
    const room = await CodingRoom.findById(roomId);
    if (!room) throw new NotFoundError('Room not found');

    room.inviteCode = this.generateInviteCode();
    await room.save();
    await this.logActivity(room._id, 'invite-regenerated', hostId);

    return room.inviteCode;
  }

  public async revokeInviteCode(roomId: string, hostId: mongoose.Types.ObjectId): Promise<string> {
    return await this.regenerateInviteCode(roomId, hostId);
  }

  // Helpers
  private async verifyHost(roomId: string | mongoose.Types.ObjectId, userId: mongoose.Types.ObjectId): Promise<void> {
    const participant = await RoomParticipant.findOne({ roomId, userId });
    if (!participant || participant.role !== 'host') {
      throw new ForbiddenError('Only the room host can perform this action');
    }
  }

  private async logActivity(roomId: mongoose.Types.ObjectId, action: string, userId?: mongoose.Types.ObjectId, meta?: any) {
    try {
      await RoomActivityLog.create({ roomId, action, userId, meta });
    } catch (err) {
      console.error('Failed to log room activity:', err);
    }
  }
}

export const roomService = new RoomService();

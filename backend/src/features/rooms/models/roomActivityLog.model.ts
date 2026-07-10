import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IRoomActivityLog extends Document {
  roomId: mongoose.Types.ObjectId;
  action:
    | 'room-created'
    | 'room-started'
    | 'room-ended'
    | 'user-joined'
    | 'user-left'
    | 'user-kicked'
    | 'user-approved'
    | 'user-rejected'
    | 'host-transferred'
    | 'role-changed'
    | 'settings-changed'
    | 'language-changed'
    | 'problem-changed'
    | 'snapshot-created'
    | 'code-restored'
    | 'execution-started'
    | 'execution-finished'
    | 'submission-created'
    | 'submission-accepted'
    | 'chat-muted'
    | 'chat-unmuted'
    | 'editor-frozen'
    | 'editor-unfrozen'
    | 'invite-regenerated'
    | 'invite-revoked'
    | 'leaderboard-frozen'
    | 'leaderboard-unfrozen';
  userId?: mongoose.Types.ObjectId;
  meta?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const roomActivityLogSchema = new Schema<IRoomActivityLog>(
  {
    roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'CodingRoom', required: true },
    action: {
      type: String,
      enum: [
        'room-created',
        'room-started',
        'room-ended',
        'user-joined',
        'user-left',
        'user-kicked',
        'user-approved',
        'user-rejected',
        'host-transferred',
        'role-changed',
        'settings-changed',
        'language-changed',
        'problem-changed',
        'snapshot-created',
        'code-restored',
        'execution-started',
        'execution-finished',
        'submission-created',
        'submission-accepted',
        'chat-muted',
        'chat-unmuted',
        'editor-frozen',
        'editor-unfrozen',
        'invite-regenerated',
        'invite-revoked',
        'leaderboard-frozen',
        'leaderboard-unfrozen',
      ],
      required: true,
    },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    meta: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

roomActivityLogSchema.index({ roomId: 1, createdAt: -1 });

export const RoomActivityLog: Model<IRoomActivityLog> = mongoose.model<IRoomActivityLog>('RoomActivityLog', roomActivityLogSchema);

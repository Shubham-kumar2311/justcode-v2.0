import mongoose, { Document, Model, Schema } from 'mongoose';

export interface ParticipantAnalytics {
  typingSpeedWpm: number;
  activeCodingSeconds: number;
  idleSeconds: number;
  executionCount: number;
  submissionCount: number;
  acceptedCount: number;
  chatMessageCount: number;
}

export interface IRoomParticipant extends Document {
  roomId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  role: 'host' | 'participant' | 'spectator';
  presenceState: 'online' | 'idle' | 'offline' | 'typing' | 'editing' | 'running' | 'submitting';
  isOnline: boolean;
  joinedAt: Date;
  leftAt?: Date;
  lastSeenAt: Date;
  approvalStatus: 'pending' | 'approved' | 'rejected';
  socketId?: string;
  analytics: ParticipantAnalytics;
  createdAt: Date;
  updatedAt: Date;
}

const roomParticipantSchema = new Schema<IRoomParticipant>(
  {
    roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'CodingRoom', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    role: {
      type: String,
      enum: ['host', 'participant', 'spectator'],
      default: 'participant',
    },
    presenceState: {
      type: String,
      enum: ['online', 'idle', 'offline', 'typing', 'editing', 'running', 'submitting'],
      default: 'offline',
    },
    isOnline: { type: Boolean, default: false },
    joinedAt: { type: Date, default: Date.now },
    leftAt: { type: Date },
    lastSeenAt: { type: Date, default: Date.now },
    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'approved',
    },
    socketId: { type: String },
    analytics: {
      typingSpeedWpm: { type: Number, default: 0 },
      activeCodingSeconds: { type: Number, default: 0 },
      idleSeconds: { type: Number, default: 0 },
      executionCount: { type: Number, default: 0 },
      submissionCount: { type: Number, default: 0 },
      acceptedCount: { type: Number, default: 0 },
      chatMessageCount: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

roomParticipantSchema.index({ roomId: 1, userId: 1 }, { unique: true });
roomParticipantSchema.index({ roomId: 1, isOnline: 1 });
roomParticipantSchema.index({ roomId: 1, role: 1 });
roomParticipantSchema.index({ roomId: 1, approvalStatus: 1 });

export const RoomParticipant: Model<IRoomParticipant> = mongoose.model<IRoomParticipant>('RoomParticipant', roomParticipantSchema);

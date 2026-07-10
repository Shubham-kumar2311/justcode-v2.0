import mongoose, { Document, Model, Schema } from 'mongoose';
import { SUPPORTED_LANGUAGES } from '../../../shared/constants/languages';

export interface RoomSettings {
  allowSpectators: boolean;
  requireHostApprovalToJoin: boolean;
  allowInviteLinks: boolean;
  maxParticipants: number;
  inviteExpiresAt?: Date;
  allowChat: boolean;
  allowVoiceChat: boolean;
  allowScreenShare: boolean;
  allowLanguageChange: boolean;
  allowCodeExecution: boolean;
  allowSubmission: boolean;
  spectatorCanChat: boolean;
  spectatorCanSeeCode: boolean;
  freezeEditor: boolean;
  autoStart: boolean;
  maxExecutionPerMinute: number;
  maxChatMessagesPerMinute: number;
  maxSubmissionsPerMinute: number;
  enableSnapshots: boolean;
  snapshotIntervalMinutes: number;
  enablePlayback: boolean;
  penaltyPerWA: number;
  codeforcesMaxScore: number;
  enableEditorialAfterEnd: boolean;
  virtualParticipation: boolean;
}

export interface RoomAnalytics {
  totalMessages: number;
  totalExecutions: number;
  totalSubmissions: number;
  totalAccepted: number;
  peakConcurrentParticipants: number;
  activeCodingTimeSeconds: number;
  totalIdleTimeSeconds: number;
  snapshotCount: number;
}

export interface ICodingRoom extends Document {
  title: string;
  createdBy: mongoose.Types.ObjectId;
  language: string;
  problemIds: mongoose.Types.ObjectId[];
  problemUnlockMode: 'all' | 'sequential';
  mode: 'collaborative' | 'contest' | 'interview' | 'classroom' | 'practice';
  status: 'waiting' | 'active' | 'ended';
  inviteCode: string;
  visibility: 'private' | 'public' | 'unlisted';
  password?: string;
  settings: RoomSettings;
  analytics: RoomAnalytics;
  scoringMode: 'icpc' | 'codeforces' | 'solved';
  startTime?: Date;
  endTime?: Date;
  frozenAt?: Date;
  countdownSeconds: number;
  templateId?: mongoose.Types.ObjectId;
  orgId?: mongoose.Types.ObjectId;
  classroomId?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const codingRoomSchema = new Schema<ICodingRoom>(
  {
    title: { type: String, required: true, trim: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    language: { type: String, required: true, enum: SUPPORTED_LANGUAGES },
    problemIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Problem' }],
    problemUnlockMode: { type: String, enum: ['all', 'sequential'], default: 'all' },
    mode: {
      type: String,
      enum: ['collaborative', 'contest', 'interview', 'classroom', 'practice'],
      required: true,
    },
    status: {
      type: String,
      enum: ['waiting', 'active', 'ended'],
      default: 'waiting',
    },
    inviteCode: { type: String, required: true, unique: true },
    visibility: {
      type: String,
      enum: ['private', 'public', 'unlisted'],
      default: 'private',
    },
    password: { type: String },
    settings: {
      allowSpectators: { type: Boolean, default: true },
      requireHostApprovalToJoin: { type: Boolean, default: false },
      allowInviteLinks: { type: Boolean, default: true },
      maxParticipants: { type: Number, default: 10 },
      inviteExpiresAt: { type: Date },
      allowChat: { type: Boolean, default: true },
      allowVoiceChat: { type: Boolean, default: false },
      allowScreenShare: { type: Boolean, default: false },
      allowLanguageChange: { type: Boolean, default: true },
      allowCodeExecution: { type: Boolean, default: true },
      allowSubmission: { type: Boolean, default: true },
      spectatorCanChat: { type: Boolean, default: false },
      spectatorCanSeeCode: { type: Boolean, default: true },
      freezeEditor: { type: Boolean, default: false },
      autoStart: { type: Boolean, default: false },
      maxExecutionPerMinute: { type: Number, default: 10 },
      maxChatMessagesPerMinute: { type: Number, default: 30 },
      maxSubmissionsPerMinute: { type: Number, default: 5 },
      enableSnapshots: { type: Boolean, default: true },
      snapshotIntervalMinutes: { type: Number, default: 5 },
      enablePlayback: { type: Boolean, default: false },
      penaltyPerWA: { type: Number, default: 20 },
      codeforcesMaxScore: { type: Number, default: 1000 },
      enableEditorialAfterEnd: { type: Boolean, default: false },
      virtualParticipation: { type: Boolean, default: false },
    },
    analytics: {
      totalMessages: { type: Number, default: 0 },
      totalExecutions: { type: Number, default: 0 },
      totalSubmissions: { type: Number, default: 0 },
      totalAccepted: { type: Number, default: 0 },
      peakConcurrentParticipants: { type: Number, default: 0 },
      activeCodingTimeSeconds: { type: Number, default: 0 },
      totalIdleTimeSeconds: { type: Number, default: 0 },
      snapshotCount: { type: Number, default: 0 },
    },
    scoringMode: { type: String, enum: ['icpc', 'codeforces', 'solved'], default: 'icpc' },
    startTime: { type: Date },
    endTime: { type: Date },
    frozenAt: { type: Date },
    countdownSeconds: { type: Number, default: 10 },
    templateId: { type: mongoose.Schema.Types.ObjectId, ref: 'RoomTemplate' },
    orgId: { type: mongoose.Schema.Types.ObjectId },
    classroomId: { type: mongoose.Schema.Types.ObjectId },
  },
  { timestamps: true }
);

// Note: inviteCode unique index is defined via the field schema (unique:true) above
codingRoomSchema.index({ status: 1, mode: 1 });
codingRoomSchema.index({ createdBy: 1, createdAt: -1 });
codingRoomSchema.index({ visibility: 1, status: 1 });
codingRoomSchema.index({ 'settings.inviteExpiresAt': 1 }, { expireAfterSeconds: 0 });
codingRoomSchema.index({ orgId: 1, classroomId: 1 }, { sparse: true });

export const CodingRoom: Model<ICodingRoom> = mongoose.model<ICodingRoom>('CodingRoom', codingRoomSchema);

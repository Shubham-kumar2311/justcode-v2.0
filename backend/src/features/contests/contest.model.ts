import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IContest extends Document {
  title: string;
  description: string;
  startTime: Date;
  endTime: Date;
  duration: number; // Duration in minutes
  problemIds: mongoose.Types.ObjectId[];
  createdBy: mongoose.Types.ObjectId;
  status: 'upcoming' | 'active' | 'ended';
  rules: string;
  scoringType: 'icpc' | 'ioi';
  // Extended fields (all optional with backward-compatible defaults)
  allowLateRegistration: boolean;
  freezeDuration: number; // Minutes before end to freeze leaderboard
  showLeaderboard: boolean;
  showEditorialAfterEnd: boolean;
  penaltyPerWrongSubmission: number; // Minutes penalty per WA (ICPC mode)
  visibility: 'public' | 'private';
  createdAt: Date;
  updatedAt: Date;
}

const contestSchema = new Schema<IContest>(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    duration: { type: Number, required: true },
    problemIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Problem' }],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: {
      type: String,
      enum: ['upcoming', 'active', 'ended'],
      default: 'upcoming',
    },
    rules: { type: String, default: '' },
    scoringType: { type: String, enum: ['icpc', 'ioi'], default: 'icpc' },
    // Extended fields with safe defaults so existing contests continue to work
    allowLateRegistration: { type: Boolean, default: true },
    freezeDuration: { type: Number, default: 0, min: 0 },
    showLeaderboard: { type: Boolean, default: true },
    showEditorialAfterEnd: { type: Boolean, default: false },
    penaltyPerWrongSubmission: { type: Number, default: 20, min: 0 },
    visibility: { type: String, enum: ['public', 'private'], default: 'public' },
  },
  { timestamps: true }
);

// Indexes for querying contests efficiently
contestSchema.index({ status: 1, startTime: -1 });
contestSchema.index({ createdBy: 1 });
contestSchema.index({ startTime: 1, status: 1 }); // For cron job queries

export const Contest: Model<IContest> = mongoose.model<IContest>('Contest', contestSchema);

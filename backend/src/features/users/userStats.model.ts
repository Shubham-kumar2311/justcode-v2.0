import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IUserStats extends Document {
  userId: mongoose.Types.ObjectId;
  totalSolved: number;
  easySolved: number;
  mediumSolved: number;
  hardSolved: number;
  currentStreak: number;
  maxStreak: number;
  lastSolveDate?: Date;
  solveHistory: { date: string; count: number }[];
  solvedProblems: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const userStatsSchema = new Schema<IUserStats>(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      immutable: true,
    },
    totalSolved: {
      type: Number,
      default: 0,
      min: 0,
    },
    easySolved: {
      type: Number,
      default: 0,
      min: 0,
    },
    mediumSolved: {
      type: Number,
      default: 0,
      min: 0,
    },
    hardSolved: {
      type: Number,
      default: 0,
      min: 0,
    },
    currentStreak: {
      type: Number,
      default: 0,
      min: 0,
    },
    maxStreak: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastSolveDate: {
      type: Date,
    },
    solveHistory: [
      {
        date: { type: String, required: true }, // Format: YYYY-MM-DD
        count: { type: Number, required: true, default: 0, min: 0 },
      },
    ],
    solvedProblems: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Problem',
      },
    ],
  },
  { timestamps: true }
);

// Index on userId for fast lookups
userStatsSchema.index({ userId: 1 });

export const UserStats: Model<IUserStats> = mongoose.model<IUserStats>('UserStats', userStatsSchema);

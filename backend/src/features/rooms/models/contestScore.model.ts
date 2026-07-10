import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IProblemResult {
  problemId: mongoose.Types.ObjectId;
  solved: boolean;
  attempts: number;
  penalty: number;
  firstSolveTime: number | null; // Minutes from contest start
  lastVerdict: string | null;
}

export interface IContestScore extends Document {
  roomId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  solved: number;
  score: number;
  penalty: number;
  lastAcceptedAt: Date | null;
  problemResults: IProblemResult[];
  rank?: number; // Usually computed dynamically
  createdAt: Date;
  updatedAt: Date;
}

const problemResultSchema = new Schema<IProblemResult>(
  {
    problemId: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem', required: true },
    solved: { type: Boolean, default: false },
    attempts: { type: Number, default: 0 },
    penalty: { type: Number, default: 0 },
    firstSolveTime: { type: Number, default: null },
    lastVerdict: { type: String, default: null },
  },
  { _id: false }
);

const contestScoreSchema = new Schema<IContestScore>(
  {
    roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'CodingRoom', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    solved: { type: Number, default: 0 },
    score: { type: Number, default: 0 },
    penalty: { type: Number, default: 0 },
    lastAcceptedAt: { type: Date, default: null },
    problemResults: [problemResultSchema],
    rank: { type: Number, default: 0 },
  },
  { timestamps: true }
);

contestScoreSchema.index({ roomId: 1, userId: 1 }, { unique: true });
contestScoreSchema.index({ roomId: 1, solved: -1, penalty: 1, lastAcceptedAt: 1 });

export const ContestScore: Model<IContestScore> = mongoose.model<IContestScore>('ContestScore', contestScoreSchema);

import mongoose, { Document, Model, Schema } from 'mongoose';

/**
 * Per-problem result stored inside a ContestStanding document.
 * Tracks attempts, penalty, and solve time for each problem separately.
 */
export interface IProblemResult {
  problemId: mongoose.Types.ObjectId;
  solved: boolean;
  attempts: number;        // Total number of submissions (including WA)
  penalty: number;         // Accumulated penalty minutes for this problem
  firstSolveTime: number | null; // Minutes elapsed from contest start when solved
  lastVerdict: string | null;    // Last submission verdict
}

/**
 * ContestStanding — one document per user per contest.
 * Updated incrementally after each submission; never rebuilt from scratch.
 */
export interface IContestStanding extends Document {
  contestId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  score: number;            // Total accepted problems (ICPC) or IOI score
  solved: number;           // Number of problems accepted
  penalty: number;          // Total penalty (ICPC: sum of per-problem penalties)
  rank: number;             // Cached rank (updated after recompute)
  problemResults: IProblemResult[];
  lastAcceptedAt: Date | null; // Timestamp of most recent accepted submission
  createdAt: Date;
  updatedAt: Date;
}

const problemResultSchema = new Schema<IProblemResult>(
  {
    problemId: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem', required: true },
    solved: { type: Boolean, default: false },
    attempts: { type: Number, default: 0, min: 0 },
    penalty: { type: Number, default: 0, min: 0 },
    firstSolveTime: { type: Number, default: null },
    lastVerdict: { type: String, default: null },
  },
  { _id: false }
);

const contestStandingSchema = new Schema<IContestStanding>(
  {
    contestId: { type: mongoose.Schema.Types.ObjectId, ref: 'Contest', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    score: { type: Number, default: 0, min: 0 },
    solved: { type: Number, default: 0, min: 0 },
    penalty: { type: Number, default: 0, min: 0 },
    rank: { type: Number, default: 0 },
    problemResults: { type: [problemResultSchema], default: [] },
    lastAcceptedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// One standing document per user per contest
contestStandingSchema.index({ contestId: 1, userId: 1 }, { unique: true });
// For fast leaderboard reads: sort by solved DESC, penalty ASC, lastAcceptedAt ASC
contestStandingSchema.index({ contestId: 1, solved: -1, penalty: 1, lastAcceptedAt: 1 });

export const ContestStanding: Model<IContestStanding> = mongoose.model<IContestStanding>(
  'ContestStanding',
  contestStandingSchema
);

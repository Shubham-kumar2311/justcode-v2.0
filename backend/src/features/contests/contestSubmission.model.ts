import mongoose, { Document, Model, Schema } from 'mongoose';

/**
 * ContestSubmission links a regular Submission document to a specific contest.
 * Verdict is stored here for convenience so the leaderboard doesn't need to
 * join the Submission collection on every read.
 */
export interface IContestSubmission extends Document {
  contestId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  problemId: mongoose.Types.ObjectId;
  submissionId: mongoose.Types.ObjectId; // Reference to the Submission document
  verdict: string | null;                // Mirrored from Submission.verdict when resolved
  score: number;
  penalty: number;  // Penalty in minutes
  submittedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const contestSubmissionSchema = new Schema<IContestSubmission>(
  {
    contestId: { type: mongoose.Schema.Types.ObjectId, ref: 'Contest', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    problemId: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem', required: true },
    submissionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Submission', required: true },
    verdict: { type: String, default: null },
    score: { type: Number, default: 0 },
    penalty: { type: Number, default: 0, min: 0 },
    submittedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Efficient per-user, per-contest, per-problem lookup
contestSubmissionSchema.index({ contestId: 1, userId: 1, problemId: 1 });
// Per-contest history (leaderboard calculation fallback)
contestSubmissionSchema.index({ contestId: 1, submittedAt: -1 });

export const ContestSubmission: Model<IContestSubmission> = mongoose.model<IContestSubmission>(
  'ContestSubmission',
  contestSubmissionSchema
);

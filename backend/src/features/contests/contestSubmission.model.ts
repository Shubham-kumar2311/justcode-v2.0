import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IContestSubmission extends Document {
  contestId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  problemId: mongoose.Types.ObjectId;
  submissionId: mongoose.Types.ObjectId; // Reference to the actual Submission document
  score: number;
  penalty: number; // Penalty in minutes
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
    score: { type: Number, default: 0 },
    penalty: { type: Number, default: 0 },
    submittedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Index to quickly fetch a user's submissions in a specific contest
contestSubmissionSchema.index({ contestId: 1, userId: 1, problemId: 1 });

export const ContestSubmission: Model<IContestSubmission> = mongoose.model<IContestSubmission>('ContestSubmission', contestSubmissionSchema);

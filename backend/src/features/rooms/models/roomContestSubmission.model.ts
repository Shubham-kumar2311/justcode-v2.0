import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IRoomContestSubmission extends Document {
  roomId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  problemId: mongoose.Types.ObjectId;
  submissionId: mongoose.Types.ObjectId; // Reference to global Submission
  verdict: string | null;
  score: number;
  penalty: number;
  submittedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const roomContestSubmissionSchema = new Schema<IRoomContestSubmission>(
  {
    roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'CodingRoom', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    problemId: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem', required: true },
    submissionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Submission', required: true },
    verdict: { type: String, default: null },
    score: { type: Number, default: 0 },
    penalty: { type: Number, default: 0 },
    submittedAt: { type: Date, required: true },
  },
  { timestamps: true }
);

roomContestSubmissionSchema.index({ roomId: 1, userId: 1, problemId: 1 });
roomContestSubmissionSchema.index({ submissionId: 1 });

export const RoomContestSubmission: Model<IRoomContestSubmission> = mongoose.model<IRoomContestSubmission>('RoomContestSubmission', roomContestSubmissionSchema);

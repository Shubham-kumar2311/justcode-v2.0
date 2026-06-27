import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IDailyChallenge extends Document {
  date: string; // YYYY-MM-DD
  problemId: mongoose.Types.ObjectId;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  createdAt: Date;
  updatedAt: Date;
}

const dailyChallengeSchema = new Schema<IDailyChallenge>(
  {
    date: { type: String, required: true, unique: true },
    problemId: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem', required: true },
    difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], required: true },
  },
  { timestamps: true }
);

export const DailyChallenge: Model<IDailyChallenge> = mongoose.model<IDailyChallenge>('DailyChallenge', dailyChallengeSchema);

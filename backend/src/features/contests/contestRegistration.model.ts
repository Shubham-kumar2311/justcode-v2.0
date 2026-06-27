import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IContestRegistration extends Document {
  contestId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  registeredAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const contestRegistrationSchema = new Schema<IContestRegistration>(
  {
    contestId: { type: mongoose.Schema.Types.ObjectId, ref: 'Contest', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    registeredAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Ensure a user can only register once per contest
contestRegistrationSchema.index({ contestId: 1, userId: 1 }, { unique: true });

export const ContestRegistration: Model<IContestRegistration> = mongoose.model<IContestRegistration>('ContestRegistration', contestRegistrationSchema);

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
  createdAt: Date;
  updatedAt: Date;
}

const contestSchema = new Schema<IContest>(
  {
    title: { type: String, required: true },
    description: { type: String, required: true },
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    duration: { type: Number, required: true },
    problemIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Problem' }],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { 
      type: String, 
      enum: ['upcoming', 'active', 'ended'], 
      default: 'upcoming' 
    },
    rules: { type: String, default: '' },
    scoringType: { type: String, enum: ['icpc', 'ioi'], default: 'icpc' },
  },
  { timestamps: true }
);

// Indexes for querying contests
contestSchema.index({ status: 1, startTime: -1 });
contestSchema.index({ createdBy: 1 });

export const Contest: Model<IContest> = mongoose.model<IContest>('Contest', contestSchema);

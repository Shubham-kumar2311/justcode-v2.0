import mongoose, { Document, Model, Schema } from 'mongoose';

export interface ILearningPathStage {
  title: string;
  problemIds: mongoose.Types.ObjectId[];
}

export interface ILearningPath extends Document {
  title: string;
  description: string;
  stages: ILearningPathStage[];
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  estimatedHours: number;
  createdAt: Date;
  updatedAt: Date;
}

const stageSchema = new Schema<ILearningPathStage>({
  title: { type: String, required: true },
  problemIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Problem' }]
}, { _id: false });

const learningPathSchema = new Schema<ILearningPath>(
  {
    title: { type: String, required: true },
    description: { type: String, required: true },
    stages: [stageSchema],
    difficulty: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced'], required: true },
    estimatedHours: { type: Number, required: true },
  },
  { timestamps: true }
);

export const LearningPath: Model<ILearningPath> = mongoose.model<ILearningPath>('LearningPath', learningPathSchema);

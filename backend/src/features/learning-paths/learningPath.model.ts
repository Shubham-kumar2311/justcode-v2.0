import mongoose, { Document, Model, Schema } from 'mongoose';

export interface ILearningPathStage {
  title: string;
  order: number;
  problemIds: mongoose.Types.ObjectId[];
}

export interface ILearningPath extends Document {
  title: string;
  slug: string;
  description: string;
  stages: ILearningPathStage[];
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  estimatedHours: number;
  createdAt: Date;
  updatedAt: Date;
}

const stageSchema = new Schema<ILearningPathStage>({
  title: { type: String, required: true, trim: true, maxlength: 100 },
  order: { type: Number, required: true },
  problemIds: {
    type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Problem' }],
    validate: {
      validator: function(v: mongoose.Types.ObjectId[]) {
        return v && v.length > 0;
      },
      message: 'A learning path stage must contain at least one problem'
    }
  }
}, { _id: false });

const learningPathSchema = new Schema<ILearningPath>(
  {
    title: { type: String, required: true, trim: true, maxlength: 100, unique: true },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    stages: [stageSchema],
    difficulty: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced'], required: true },
    estimatedHours: { type: Number, required: true, min: 1 },
  },
  { timestamps: true }
);

learningPathSchema.index({ difficulty: 1 });

export const LearningPath: Model<ILearningPath> = mongoose.model<ILearningPath>('LearningPath', learningPathSchema);

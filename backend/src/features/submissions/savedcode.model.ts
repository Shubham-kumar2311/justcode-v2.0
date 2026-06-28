import mongoose, { Document, Model, Schema } from 'mongoose';
import { SUPPORTED_LANGUAGES } from '../../shared/constants/languages';

export interface ISavedCode extends Document {
  userId: mongoose.Types.ObjectId;
  problemId: mongoose.Types.ObjectId;
  language: string;
  code: string;
  updatedAt: Date;
  createdAt: Date;
}

const savedCodeSchema = new Schema<ISavedCode>(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      immutable: true
    },
    problemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Problem',
      required: true,
      immutable: true
    },
    language: {
      type: String,
      required: true,
      enum: SUPPORTED_LANGUAGES,
      immutable: true
    },
    code: {
      type: String,
      default: '',
      maxlength: 500000
    },
  },
  { timestamps: true }
);

// One draft per user/problem/language combo
savedCodeSchema.index({ userId: 1, problemId: 1, language: 1 }, { unique: true });
savedCodeSchema.index({ userId: 1, updatedAt: -1 });

export const SavedCode: Model<ISavedCode> = mongoose.model<ISavedCode>('SavedCode', savedCodeSchema);

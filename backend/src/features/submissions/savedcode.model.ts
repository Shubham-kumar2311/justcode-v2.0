import mongoose, { Document, Model, Schema } from 'mongoose';
import { SUPPORTED_LANGUAGES } from '../../shared/constants/languages';

export interface ISavedCode extends Document {
  _id: mongoose.Types.ObjectId;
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
    },
    problemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Problem',
      required: true,
    },
    language: {
      type: String,
      required: true,
      enum: SUPPORTED_LANGUAGES,
    },
    code: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

// One draft per user/problem/language combo
savedCodeSchema.index({ userId: 1, problemId: 1, language: 1 }, { unique: true });

export const SavedCode: Model<ISavedCode> = mongoose.model<ISavedCode>('SavedCode', savedCodeSchema);

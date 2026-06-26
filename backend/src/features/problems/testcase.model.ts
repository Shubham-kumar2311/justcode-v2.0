import mongoose, { Document, Model, Schema } from 'mongoose';

export interface ITestcase extends Document {
  _id: mongoose.Types.ObjectId;
  problemId: mongoose.Types.ObjectId;
  input: string;
  expected_output: string;
  is_sample: boolean;
  explanation?: string;
  order: number;
  is_active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const testcaseSchema = new Schema<ITestcase>(
  {
    problemId: {
      type: Schema.Types.ObjectId,
      ref: 'Problem',
      required: true,
    },
    input: {
      type: String,
      required: true,
    },
    expected_output: {
      type: String,
      required: true,
    },
    is_sample: {
      type: Boolean,
      default: false,
    },
    explanation: {
      type: String,
    },
    order: {
      type: Number,
      required: true,
      default: 0,
    },
    is_active: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

testcaseSchema.index({ problemId: 1, order: 1 });

export const Testcase: Model<ITestcase> = mongoose.model<ITestcase>('Testcase', testcaseSchema);

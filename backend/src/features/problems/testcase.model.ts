import mongoose, { Document, Model, Schema } from 'mongoose';

export interface ITestCaseSubdocument extends mongoose.Types.Subdocument {
  input: any;
  output: any;
  explanation?: string;
}

export interface ITestcase extends Document {
  _id: mongoose.Types.ObjectId;
  problemId: mongoose.Types.ObjectId;
  sampleTests: mongoose.Types.DocumentArray<ITestCaseSubdocument>;
  hiddenTests: mongoose.Types.DocumentArray<ITestCaseSubdocument>;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const testCaseSchema = new Schema<ITestCaseSubdocument>({
  input: {
    type: Schema.Types.Mixed,
    required: true,
  },
  output: {
    type: Schema.Types.Mixed,
    required: true,
  },
  explanation: {
    type: String,
    trim: true,
  },
});

const testcaseSchema = new Schema<ITestcase>(
  {
    problemId: {
      type: Schema.Types.ObjectId,
      ref: 'Problem',
      required: true,
      unique: true,
      immutable: true,
    },
    sampleTests: {
      type: [testCaseSchema],
      default: [],
    },
    hiddenTests: {
      type: [testCaseSchema],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

export const Testcase: Model<ITestcase> = mongoose.model<ITestcase>('Testcase', testcaseSchema);

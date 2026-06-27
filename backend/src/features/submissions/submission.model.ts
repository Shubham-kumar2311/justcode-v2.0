import mongoose, { Document, Model, Schema } from 'mongoose';

export type SubmissionStatus =
  | 'PENDING'
  | 'COMPILING'
  | 'RUNNING'
  | 'JUDGING'
  | 'ACCEPTED'
  | 'WRONG_ANSWER'
  | 'TIME_LIMIT_EXCEEDED'
  | 'MEMORY_LIMIT_EXCEEDED'
  | 'RUNTIME_ERROR'
  | 'COMPILATION_ERROR'
  | 'INTERNAL_ERROR';

export interface ITestCaseResult {
  index: number;
  input: string;
  expectedOutput: string;
  actualOutput: string | null;
  passed: boolean;
  error: string | null;
  runtimeMs: number;
  memoryKB: number;
}

export interface IExecutionLog {
  testcaseIndex: number;
  stdout: string;
  stderr: string;
  runtime: number;  // ms
  memory: number;   // KB
}

export interface ISubmission extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  problemId: mongoose.Types.ObjectId;
  code: string;
  language: string;
  status: SubmissionStatus;
  verdict: SubmissionStatus | null;
  runtime: number;       // total ms across all testcases
  memory: number;        // peak KB
  compilationOutput: string | null;
  score: number;         // percentage of testcases passed
  totalTestcases: number;
  passedTestcases: number;
  testCaseResults: ITestCaseResult[];
  executionLogs: IExecutionLog[];
  submittedAt: Date;
}

const testCaseResultSchema = new Schema<ITestCaseResult>(
  {
    index: { type: Number, required: true },
    input: { type: String, required: true },
    expectedOutput: { type: String, required: true },
    actualOutput: { type: String, default: null },
    passed: { type: Boolean, required: true },
    error: { type: String, default: null },
    runtimeMs: { type: Number, default: 0 },
    memoryKB: { type: Number, default: 0 },
  },
  { _id: false }
);

const SUBMISSION_STATUSES: SubmissionStatus[] = [
  'PENDING',
  'COMPILING',
  'RUNNING',
  'JUDGING',
  'ACCEPTED',
  'WRONG_ANSWER',
  'TIME_LIMIT_EXCEEDED',
  'MEMORY_LIMIT_EXCEEDED',
  'RUNTIME_ERROR',
  'COMPILATION_ERROR',
  'INTERNAL_ERROR',
];

const executionLogSchema = new Schema<IExecutionLog>(
  {
    testcaseIndex: { type: Number, required: true },
    stdout: { type: String, default: '' },
    stderr: { type: String, default: '' },
    runtime: { type: Number, default: 0 },
    memory: { type: Number, default: 0 },
  },
  { _id: false }
);

const submissionSchema = new Schema<ISubmission>(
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
    code: {
      type: String,
      required: true,
    },
    language: {
      type: String,
      required: true,
      enum: ['c', 'cpp', 'java', 'python', 'javascript'],
    },
    status: {
      type: String,
      enum: SUBMISSION_STATUSES,
      required: true,
      default: 'PENDING',
    },
    verdict: {
      type: String,
      enum: [...SUBMISSION_STATUSES, null],
      default: null,
    },
    runtime: { type: Number, default: 0 },
    memory: { type: Number, default: 0 },
    compilationOutput: { type: String, default: null },
    score: { type: Number, default: 0 },
    totalTestcases: { type: Number, default: 0 },
    passedTestcases: { type: Number, default: 0 },
    testCaseResults: [testCaseResultSchema],
    executionLogs: { type: [executionLogSchema], default: [] },
    submittedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

// Indexes for faster history queries
submissionSchema.index({ userId: 1, problemId: 1 });
submissionSchema.index({ userId: 1, submittedAt: -1 });
submissionSchema.index({ problemId: 1, status: 1 });

export const Submission: Model<ISubmission> = mongoose.model<ISubmission>('Submission', submissionSchema);

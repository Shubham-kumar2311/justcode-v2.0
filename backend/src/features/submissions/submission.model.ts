import mongoose, { Document, Model, Schema } from 'mongoose';
import { SUPPORTED_LANGUAGES } from '../../shared/constants/languages';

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
  executionLogs?: IExecutionLog[];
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
    runtimeMs: { type: Number, default: 0, min: 0 },
    memoryKB: { type: Number, default: 0, min: 0 },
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
    runtime: { type: Number, default: 0, min: 0 },
    memory: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const submissionSchema = new Schema<ISubmission>(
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
    code: {
      type: String,
      required: true,
      maxlength: 1000000
    },
    language: {
      type: String,
      required: true,
      enum: SUPPORTED_LANGUAGES,
      immutable: true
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
    runtime: { type: Number, default: 0, min: 0 },
    memory: { type: Number, default: 0, min: 0 },
    compilationOutput: { type: String, default: null },
    score: { type: Number, default: 0, min: 0, max: 100 },
    totalTestcases: { type: Number, default: 0, min: 0 },
    passedTestcases: { type: Number, default: 0, min: 0 },
    testCaseResults: [testCaseResultSchema],
    executionLogs: { type: [executionLogSchema], select: false },
    submittedAt: {
      type: Date,
      default: Date.now,
      immutable: true
    },
  },
  { timestamps: true }
);

submissionSchema.pre('save', function(next) {
  if (this.passedTestcases > this.totalTestcases) {
    this.passedTestcases = this.totalTestcases;
  }
  
  if (this.totalTestcases > 0 && this.isModified('testCaseResults')) {
    // If we have actual testCaseResults, we can accurately derive score/passes
    if (this.testCaseResults && this.testCaseResults.length > 0) {
      const passes = this.testCaseResults.filter(tc => tc.passed).length;
      this.passedTestcases = passes;
      this.totalTestcases = this.testCaseResults.length;
    }
    
    this.score = Math.round((this.passedTestcases / this.totalTestcases) * 100);
  }
  
  // Ensure bounds
  if (this.score < 0) this.score = 0;
  if (this.score > 100) this.score = 100;
  
  next();
});

// Indexes for faster history queries
submissionSchema.index({ userId: 1, problemId: 1 });
submissionSchema.index({ userId: 1, submittedAt: -1 });
submissionSchema.index({ problemId: 1, status: 1 });
submissionSchema.index({ problemId: 1, submittedAt: -1 });

export const Submission: Model<ISubmission> = mongoose.model<ISubmission>('Submission', submissionSchema);

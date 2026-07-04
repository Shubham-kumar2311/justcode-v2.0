import mongoose, { Document, Model, Schema } from 'mongoose';

// ─── Metadata Constants ────────────────────────────────────────────────────────

export const PROBLEM_TYPES = [
  'primitive',
  'string',
  'array',
  'matrix',
  'linked_list',
  'binary_tree',
  'nary_tree',
  'graph',
  'interval',
  'random_pointer',
  'design',
  'custom',
] as const;

export const HELPER_NAMES = [
  'ListNode',
  'TreeNode',
  'Node',
  'RandomNode',
  'Interval',
] as const;

export type ProblemType = (typeof PROBLEM_TYPES)[number];
export type HelperName = (typeof HELPER_NAMES)[number];

// ─── Metadata Interfaces ───────────────────────────────────────────────────────

export interface IProblemParameter {
  name: string;
  type: string;
}

export interface IProblemMetadata {
  metadataVersion: 1;
  problemType: ProblemType;
  functionName: string;
  returnType: string;
  parameters: IProblemParameter[];
  requiredHelpers: HelperName[];
  imports: {
    java: string;
    cpp: string;
    python: string;
    javascript: string;
  };
}

// ─── Problem Interface ─────────────────────────────────────────────────────────

export interface IProblem extends Document {
  _id: mongoose.Types.ObjectId;
  id: number;
  frontendId: number;
  title: string;
  slug: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  description: string;
  examples: {
    exampleNum?: number;
    exampleText: string;
    images?: string[];
  }[];
  constraints: string[];
  topics: string[];
  companies: string[];
  hints: string[];
  codeSnippets: Map<string, string>;
  solution?: string;
  followUps: string[];
  acceptanceRate: number;
  totalSubmissions: number;
  totalAccepted: number;
  isPremium: boolean;
  likes: number;
  dislikes: number;
  status: 'published' | 'draft' | 'archived' | 'hidden' | 'contest_only';
  metadata?: IProblemMetadata;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Mongoose Schema ───────────────────────────────────────────────────────────

const problemSchema = new Schema<IProblem>(
  {
    id: { type: Number, required: true, unique: true, immutable: true },
    frontendId: { type: Number, required: true, unique: true, immutable: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, immutable: true },
    difficulty: { type: String, required: true, enum: ['Easy', 'Medium', 'Hard'] },
    description: { type: String, required: true, trim: true },
    examples: [
      {
        exampleNum: { type: Number },
        exampleText: { type: String, required: true },
        images: { type: [String], default: [] },
      },
    ],
    constraints: { type: [String], default: [] },
    topics: { type: [String], default: [] },
    companies: { type: [String], default: [] },
    hints: { type: [String], default: [] },
    codeSnippets: { type: Map, of: String, default: {} },
    solution: { type: String },
    followUps: { type: [String], default: [] },
    acceptanceRate: { type: Number, default: 0, min: 0, max: 100 },
    totalSubmissions: { type: Number, default: 0, min: 0 },
    totalAccepted: { type: Number, default: 0, min: 0 },
    isPremium: { type: Boolean, default: false },
    likes: { type: Number, default: 0, min: 0 },
    dislikes: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: ['published', 'draft', 'archived', 'hidden', 'contest_only'], default: 'draft' },

    // ── Execution Metadata ─────────────────────────────────────────────────
    metadata: {
      metadataVersion: { type: Number, default: 1 },
      problemType: {
        type: String,
        enum: PROBLEM_TYPES,
      },
      functionName: { type: String, trim: true },
      returnType: { type: String, trim: true },
      parameters: [
        {
          _id: false,
          name: { type: String },
          type: { type: String },
        },
      ],
      requiredHelpers: [
        {
          type: String,
          enum: HELPER_NAMES,
        },
      ],
      imports: {
        java: { type: String, default: '' },
        cpp: { type: String, default: '' },
        python: { type: String, default: '' },
        javascript: { type: String, default: '' },
      },
    },
  },
  { timestamps: true }
);

problemSchema.index({ title: 'text', description: 'text' });
problemSchema.index({ difficulty: 1, frontendId: 1 });
problemSchema.index({ topics: 1 });

export const Problem: Model<IProblem> = mongoose.model<IProblem>('Problem', problemSchema);

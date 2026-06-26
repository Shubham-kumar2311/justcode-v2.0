import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IProblem extends Document {
  _id: mongoose.Types.ObjectId;
  id: number;
  frontend_id: number;
  title: string;
  slug: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  description: string;
  examples: {
    input: string;
    output: string;
  }[];
  run_test: {
    input: string[];
    output: string;
  }[];
  constraints: string;
  input_form: string;
  topics: string[];
  companies: string[];
  hints: string[];
  code_snippets: Map<string, string>;
  solution?: string;
  follow_ups: string[];
  acceptance_rate: number;
  total_submissions: number;
  total_accepted: number;
  is_premium: boolean;
  status: 'published' | 'draft' | 'archived';
  createdAt: Date;
  updatedAt: Date;
}

const problemSchema = new Schema<IProblem>(
  {
    id: { type: Number, required: true, unique: true },
    frontend_id: { type: Number, required: true, unique: true },
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    difficulty: { type: String, required: true, enum: ['Easy', 'Medium', 'Hard'] },
    description: { type: String, required: true },
    examples: [
      {
        input: { type: String, required: true },
        output: { type: String, required: true },
      },
    ],
    run_test: [
      {
        input: { type: [String], required: true },
        output: { type: String, required: true },
      },
    ],
    constraints: { type: String, required: true },
    input_form: { type: String, required: true },
    topics: { type: [String], default: [] },
    companies: { type: [String], default: [] },
    hints: { type: [String], default: [] },
    code_snippets: { type: Map, of: String, default: {} },
    solution: { type: String },
    follow_ups: { type: [String], default: [] },
    acceptance_rate: { type: Number, default: 0 },
    total_submissions: { type: Number, default: 0 },
    total_accepted: { type: Number, default: 0 },
    is_premium: { type: Boolean, default: false },
    status: { type: String, enum: ['published', 'draft', 'archived'], default: 'draft' },
  },
  { timestamps: true }
);

problemSchema.index({ title: 'text', description: 'text' });
problemSchema.index({ difficulty: 1, frontend_id: 1 });
problemSchema.index({ topics: 1 });

export const Problem: Model<IProblem> = mongoose.model<IProblem>('Problem', problemSchema);

import { z } from 'zod';
import { paginationSchema } from '../../shared/validators/pagination.validator';
import { PROBLEM_TYPES, HELPER_NAMES } from './problem.model';

// ─── Problem List Query ────────────────────────────────────────────────────────

export const problemListQuerySchema = paginationSchema.extend({
  difficulty: z.enum(['Easy', 'Medium', 'Hard']).optional(),
  search: z.string().optional(),
  topics: z.union([z.string(), z.array(z.string())]).optional(),
  companies: z.union([z.string(), z.array(z.string())]).optional(),
  status: z.enum(['published', 'draft', 'archived', 'hidden', 'contest_only', 'all']).optional(),
  isPremium: z.string().optional(), // 'true' or 'false'
  sort: z.string().optional(), // e.g. 'frontendId', '-difficulty', 'acceptanceRate'
});

export type ProblemListQuery = z.infer<typeof problemListQuerySchema>;

// ─── Problem Core Schema (create / update) ─────────────────────────────────────

export const problemCoreSchema = z.object({
  id: z.number().int(),
  frontendId: z.number().int(),
  title: z.string().min(1).max(200),
  slug: z.string().min(1),
  difficulty: z.enum(['Easy', 'Medium', 'Hard']),
  description: z.string().min(1),
  examples: z.array(
    z.object({
      exampleNum: z.number().optional(),
      exampleText: z.string(),
      images: z.array(z.string()).optional(),
    })
  ).default([]),
  constraints: z.array(z.string()).default([]),
  topics: z.array(z.string()).default([]),
  companies: z.array(z.string()).default([]),
  hints: z.array(z.string()).default([]),
  codeSnippets: z.record(z.string()).default({}),
  solution: z.string().optional(),
  followUps: z.array(z.string()).default([]),
  acceptanceRate: z.number().min(0).max(100).default(0),
  totalSubmissions: z.number().min(0).default(0),
  totalAccepted: z.number().min(0).default(0),
  likes: z.number().min(0).default(0),
  dislikes: z.number().min(0).default(0),
  isPremium: z.boolean().default(false),
  status: z.enum(['published', 'draft', 'archived', 'hidden', 'contest_only']).default('draft'),
});

export const createProblemSchema = problemCoreSchema;
export const updateProblemSchema = problemCoreSchema.partial();

// ─── Metadata Schema ───────────────────────────────────────────────────────────

const langStringsSchema = z.object({
  java: z.string(),
  cpp: z.string(),
  python: z.string(),
  javascript: z.string(),
});

export const problemMetadataSchema = z.object({
  metadataVersion: z.literal(1),
  problemType: z.enum(PROBLEM_TYPES),
  functionName: z.string().min(1, 'functionName is required'),
  returnType: z.string().min(1, 'returnType is required'),
  parameters: z.array(
    z.object({
      name: z.string().min(1),
      type: z.string().min(1),
    })
  ),
  requiredHelpers: z.array(z.enum(HELPER_NAMES)),
  imports: langStringsSchema,
  codeSnippets: langStringsSchema,
});

export type ProblemMetadataInput = z.infer<typeof problemMetadataSchema>;

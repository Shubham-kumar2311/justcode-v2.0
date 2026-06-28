import { z } from 'zod';
import { paginationSchema } from '../../shared/validators/pagination.validator';

export const problemListQuerySchema = paginationSchema.extend({
  difficulty: z.enum(['Easy', 'Medium', 'Hard']).optional(),
  search: z.string().optional(),
  topics: z.union([z.string(), z.array(z.string())]).optional(),
  companies: z.union([z.string(), z.array(z.string())]).optional(),
  status: z.enum(['published', 'draft', 'archived']).optional(),
  isPremium: z.string().optional(), // 'true' or 'false'
  sort: z.string().optional(), // e.g. 'frontendId', '-difficulty', 'acceptanceRate'
});

export type ProblemListQuery = z.infer<typeof problemListQuerySchema>;

// Full Problem Validation Schema (for create/update in admin panel eventually)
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
  status: z.enum(['published', 'draft', 'archived']).default('draft'),
});

export const createProblemSchema = problemCoreSchema;
export const updateProblemSchema = problemCoreSchema.partial();

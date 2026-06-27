import { z } from 'zod';
import { paginationSchema } from '../../shared/validators/pagination.validator';

export const problemListQuerySchema = paginationSchema.extend({
  difficulty: z.enum(['Easy', 'Medium', 'Hard']).optional(),
  search: z.string().optional(),
  topics: z.union([z.string(), z.array(z.string())]).optional(),
  companies: z.union([z.string(), z.array(z.string())]).optional(),
  status: z.enum(['published', 'draft', 'archived']).optional(),
  is_premium: z.string().optional(), // 'true' or 'false'
  sort: z.string().optional(), // e.g. 'frontend_id', '-difficulty', 'acceptance_rate'
});

export type ProblemListQuery = z.infer<typeof problemListQuerySchema>;

// Full Problem Validation Schema (for create/update in admin panel eventually)
export const problemCoreSchema = z.object({
  id: z.number().int(),
  frontend_id: z.number().int(),
  title: z.string().min(1),
  slug: z.string().min(1),
  difficulty: z.enum(['Easy', 'Medium', 'Hard']),
  description: z.string().min(1),
  examples: z.array(
    z.object({
      input: z.string(),
      output: z.string(),
    })
  ),
  run_test: z.array(
    z.object({
      input: z.array(z.string()),
      output: z.string(),
    })
  ),
  constraints: z.string(),
  input_form: z.string(),
  topics: z.array(z.string()).default([]),
  companies: z.array(z.string()).default([]),
  hints: z.array(z.string()).default([]),
  code_snippets: z.record(z.string()).default({}),
  solution: z.string().optional(),
  follow_ups: z.array(z.string()).default([]),
  is_premium: z.boolean().default(false),
  status: z.enum(['published', 'draft', 'archived']).default('draft'),
});

export const createProblemSchema = problemCoreSchema;
export const updateProblemSchema = problemCoreSchema.partial();

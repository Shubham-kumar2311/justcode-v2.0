import { z } from 'zod';
import { objectIdSchema } from '../../shared/validators/objectId.validator';
import { SUPPORTED_LANGUAGES } from '../../shared/constants/languages';

export const runCodeSchema = z.object({
  code: z.string().min(1, 'Code cannot be empty'),
  language: z.string().refine(val => SUPPORTED_LANGUAGES.includes(val), {
    message: `Unsupported language. Must be one of: ${SUPPORTED_LANGUAGES.join(', ')}`,
  }),
  problemId: objectIdSchema,
});

export const runFreeformSchema = z.object({
  code: z.string().min(1, 'Code cannot be empty'),
  language: z.string().refine(val => SUPPORTED_LANGUAGES.includes(val), {
    message: `Unsupported language. Must be one of: ${SUPPORTED_LANGUAGES.join(', ')}`,
  }),
  stdin: z.string().optional().default(''),
});

export type RunCodeInput = z.infer<typeof runCodeSchema>;
export type RunFreeformInput = z.infer<typeof runFreeformSchema>;


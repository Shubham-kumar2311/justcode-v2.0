import { z } from 'zod';

export const updateProfileSchema = z.object({
  username: z.string().min(3).max(30).trim().optional(),
  email: z.string().email().trim().toLowerCase().optional(),
  password: z.string().min(8).max(100).optional(),
  displayName: z.string().max(50).trim().optional(),
  avatar: z.string().max(5000000).optional().or(z.literal('')),
}).refine(data => data.username || data.email || data.password || data.displayName || data.avatar !== undefined, {
  message: 'At least one field must be provided to update',
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

export const updateSettingsSchema = z.object({
  theme: z.enum(['light', 'dark', 'system']).optional(),
  editorFontSize: z.number().min(10).max(32).optional(),
  editorTabSize: z.union([z.literal(2), z.literal(4), z.literal(8)]).optional(),
  emailNotifications: z.boolean().optional(),
}).refine(data => Object.keys(data).length > 0, {
  message: 'At least one setting must be provided to update',
});

export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;

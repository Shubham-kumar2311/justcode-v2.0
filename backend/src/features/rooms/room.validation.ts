import { z } from 'zod';
import { SUPPORTED_LANGUAGES } from '../../shared/constants/languages';

const objectIdPattern = /^[0-9a-fA-F]{24}$/;

export const roomSettingsSchema = z.object({
  allowSpectators: z.boolean().optional(),
  requireHostApprovalToJoin: z.boolean().optional(),
  allowInviteLinks: z.boolean().optional(),
  maxParticipants: z.number().min(2).max(100).optional(),
  inviteExpiresAt: z.string().datetime().optional(),
  allowChat: z.boolean().optional(),
  allowVoiceChat: z.boolean().optional(),
  allowScreenShare: z.boolean().optional(),
  allowLanguageChange: z.boolean().optional(),
  allowCodeExecution: z.boolean().optional(),
  allowSubmission: z.boolean().optional(),
  spectatorCanChat: z.boolean().optional(),
  spectatorCanSeeCode: z.boolean().optional(),
  freezeEditor: z.boolean().optional(),
  autoStart: z.boolean().optional(),
  maxExecutionPerMinute: z.number().min(1).optional(),
  maxChatMessagesPerMinute: z.number().min(1).optional(),
  maxSubmissionsPerMinute: z.number().min(1).optional(),
  enableSnapshots: z.boolean().optional(),
  snapshotIntervalMinutes: z.number().min(1).optional(),
  enablePlayback: z.boolean().optional(),
  penaltyPerWA: z.number().min(0).optional(),
  codeforcesMaxScore: z.number().min(100).optional(),
  enableEditorialAfterEnd: z.boolean().optional(),
  virtualParticipation: z.boolean().optional(),
});

export const createRoomSchema = z.object({
  title: z.string().min(3).max(100),
  language: z.enum(SUPPORTED_LANGUAGES as [string, ...string[]]),
  problemIds: z.array(z.string().regex(objectIdPattern)).optional(),
  problemUnlockMode: z.enum(['all', 'sequential']).optional(),
  mode: z.enum(['collaborative', 'contest', 'interview', 'classroom', 'practice']),
  visibility: z.enum(['private', 'public', 'unlisted']).optional(),
  password: z.string().optional(),
  scoringMode: z.enum(['icpc', 'codeforces', 'solved']).optional(),
  countdownSeconds: z.number().min(0).max(300).optional(),
  templateId: z.string().regex(objectIdPattern).optional(),
  settings: roomSettingsSchema.optional(),
});

export const updateSettingsSchema = roomSettingsSchema;

export const paginationSchema = z.object({
  page: z.string().regex(/^\d+$/).transform(Number).optional(),
  limit: z.string().regex(/^\d+$/).transform(Number).optional(),
});

export const playbackEventsQuerySchema = z.object({
  fromOffsetMs: z.string().regex(/^\d+$/).transform(Number),
  toOffsetMs: z.string().regex(/^\d+$/).transform(Number),
  limit: z.string().regex(/^\d+$/).transform(Number).optional(),
});

export const compareSnapshotsQuerySchema = z.object({
  snapshotIdA: z.string().regex(objectIdPattern),
  snapshotIdB: z.string().regex(objectIdPattern),
});

export const createTemplateSchema = z.object({
  name: z.string().min(3).max(50),
  description: z.string().min(10).max(500),
  mode: z.enum(['collaborative', 'contest', 'interview', 'classroom', 'practice']),
  defaultSettings: roomSettingsSchema,
});

import { z } from 'zod';

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must be at most 128 characters');

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required').max(128),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10, 'Invalid reset token'),
  password: passwordSchema,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: passwordSchema,
});

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  avatar: z
    .string()
    .max(290_000, 'Avatar data URL is too large (max ~200 KB)')
    .refine(
      (val) =>
        val.startsWith('sticker:') ||
        val.startsWith('data:image/png;base64,') ||
        val.startsWith('data:image/jpeg;base64,') ||
        val.startsWith('data:image/webp;base64,') ||
        val.startsWith('data:image/svg+xml;base64,'),
      'Avatar must be a sticker id or valid PNG/JPEG/WebP/SVG data URL'
    )
    .optional(),
  college: z.string().trim().max(120).optional(),
  graduationYear: z.number().int().min(2000).max(2040).nullable().optional(),
  targetRole: z.enum(['Backend', 'Full-Stack', 'SWE']).optional(),
  targetCompanies: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
  companyType: z.enum(['Service', 'Product', 'Startup']).optional(),
  interviewDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD date format')
    .nullable()
    .optional(),
  dailyGoalHours: z.number().min(0.5).max(16).optional(),
  timezone: z.string().trim().min(1).max(80).optional(),
  bio: z.string().trim().max(400).optional(),
  theme: z.enum(['light', 'dark', 'system']).optional(),
});

export const batchItemsSchema = z.object({
  updates: z
    .array(
      z.object({
        itemId: z.string().trim().min(1).max(160),
        done: z.boolean(),
      })
    )
    .min(1)
    .max(100),
  clientDay: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});

export const phaseUpdateSchema = z.object({
  note: z.string().max(5000).optional(),
  dsaSolved: z.number().int().min(0).max(5000).optional(),
  phaseCompletedAt: z.string().nullable().optional(),
});

export const importProgressSchema = z.object({
  templateVersion: z.number().int().positive().optional(),
  done: z.record(z.string(), z.string()).default({}),
  notes: z.record(z.string(), z.string()).default({}),
  dsaSolved: z.record(z.string(), z.number().int().min(0)).default({}),
  phaseCompletedAt: z.record(z.string(), z.string()).default({}),
});

export const roadmapItemSchema = z.object({
  id: z.string().trim().min(1).max(160),
  label: z.string().trim().min(1).max(300),
});

export const roadmapGroupSchema = z.object({
  id: z.string().trim().min(1).max(160),
  title: z.string().trim().min(1).max(120),
  tag: z.enum(['MUST', 'GOOD', 'BONUS', 'NEW']),
  items: z.array(roadmapItemSchema),
});

export const roadmapPhaseSchema = z.object({
  id: z.string().trim().min(1).max(160),
  title: z.string().trim().min(1).max(160),
  weeks: z.string().trim().min(1).max(60),
  whyNote: z.string().max(400).default(''),
  selfTest: z.string().max(400).default(''),
  groups: z.array(roadmapGroupSchema),
  problemsTarget: z.number().int().min(0).max(500).optional(),
  classicsNote: z.string().max(600).optional(),
});

export const roadmapTrackSchema = z.object({
  id: z.enum(['trackB', 'trackA']),
  name: z.string().trim().min(1).max(120),
  shortName: z.string().trim().min(1).max(40),
  description: z.string().trim().max(400).default(''),
  phases: z.array(roadmapPhaseSchema),
  skipNote: z.string().max(600).optional(),
});

export const adminRoadmapUpdateSchema = z.object({
  tracks: z.array(roadmapTrackSchema).min(1).max(5),
});

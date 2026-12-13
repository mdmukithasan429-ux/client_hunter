import { z } from 'zod';

/** CRM pipeline stages — values stored on Lead.pipelineStage. */
export const pipelineStageSchema = z.enum(['discovered', 'qualified', 'contacted', 'won']);
export type PipelineStageValue = z.infer<typeof pipelineStageSchema>;

const verificationStatusSchema = z.enum(['UNVERIFIED', 'VERIFIED', 'CATCH_ALL', 'INVALID']);

const optionalEmail = z
  .union([z.string().trim().email('Invalid email address'), z.literal('')])
  .optional();

const optionalUrl = z
  .union([z.string().trim().url('Invalid URL').max(500), z.literal('')])
  .optional();

/** Fields a client may set on a lead (create/update share the CRM surface). */
const leadFields = {
  name: z.string().trim().min(1, 'Name is required').max(255),
  jobTitle: z.string().trim().max(255).optional(),
  company: z.string().trim().min(1, 'Company name is required').max(255),
  email: optionalEmail,
  phone: z.string().trim().max(50).optional(),
  location: z.string().trim().max(255).optional(),
  industry: z.string().trim().max(100).optional(),
  companySize: z.string().trim().max(50).optional(),
  intentSignal: z.string().trim().max(500).optional(),
  confidence: z.number().min(0).max(100).optional(),
  pipelineStage: pipelineStageSchema.optional(),
  notes: z.string().max(2000).optional(),
  saved: z.boolean().optional(),
  sourcePlatform: z.string().trim().max(100).optional(),
  linkedinUrl: optionalUrl,
  domain: z.string().trim().max(255).optional(),
  verificationStatus: verificationStatusSchema.optional(),
};

/**
 * POST /leads — manual CRM create. `userId` is optional here because an
 * authenticated caller is scoped to their own id by the controller; the
 * legacy machine-key path still requires it (enforced in the controller).
 */
export const createLeadSchema = z.object({
  userId: z.string().cuid('Invalid userId').optional(),
  ...leadFields,
});

/** PATCH /leads/:id — every field optional. */
export const updateLeadSchema = z
  .object({
    userId: z.string().cuid('Invalid userId').optional(),
    ...leadFields,
  })
  .partial();

/** POST /leads/bulk — bulk stage/save/delete for the CRM toolbar. */
export const bulkLeadSchema = z
  .object({
    ids: z.array(z.string().min(1)).min(1, 'At least one lead id is required').max(100),
    action: z.enum(['delete', 'stage', 'save', 'unsave']),
    stage: pipelineStageSchema.optional(),
  })
  .refine((value) => value.action !== 'stage' || Boolean(value.stage), {
    message: 'stage is required when action is "stage"',
    path: ['stage'],
  });

/** POST /admin/users — admin-created account (password stored bcrypt-hashed). */
export const adminCreateUserSchema = z.object({
  name: z.string().trim().min(1).max(255).optional(),
  email: z.string().trim().toLowerCase().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters long'),
  plan: z.enum(['FREE', 'PRO', 'ENTERPRISE']).optional().default('FREE'),
  credits: z.number().int().min(0).optional().default(0),
  isAdmin: z.boolean().optional().default(false),
});

/**
 * PATCH /admin/users/:id — admin account management. Email is intentionally
 * not editable here (it is the login identity); use delete + recreate.
 */
export const adminUpdateUserSchema = z.object({
  name: z.string().trim().min(1).max(255).optional(),
  plan: z.enum(['FREE', 'PRO', 'ENTERPRISE']).optional(),
  credits: z.number().int().min(0).optional(),
  isAdmin: z.boolean().optional(),
  disabled: z.boolean().optional(),
});

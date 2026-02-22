import { z } from 'zod';
import { ACTIVITY_TYPES, ENTITY_TYPES, OPPORTUNITY_STAGES } from './constants.js';

// ── Auth Schemas ──────────────────────────────────────────────

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
});

// ── Account Schemas ───────────────────────────────────────────

export const accountCreateSchema = z.object({
  name: z.string().min(1, 'Account name is required'),
  industry: z.string().optional(),
  website: z.string().url('Invalid URL').optional().or(z.literal('')),
  phone: z.string().optional(),
  addressStreet: z.string().optional(),
  addressCity: z.string().optional(),
  addressState: z.string().optional(),
  addressZip: z.string().optional(),
  addressCountry: z.string().optional(),
  annualRevenue: z.number().nonnegative().optional(),
  employeeCount: z.number().int().nonnegative().optional(),
  description: z.string().optional(),
});

export const accountUpdateSchema = accountCreateSchema.partial();

// ── Contact Schemas ───────────────────────────────────────────

export const contactCreateSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  phone: z.string().optional(),
  mobile: z.string().optional(),
  title: z.string().optional(),
  department: z.string().optional(),
  accountId: z.string().optional(),
});

export const contactUpdateSchema = contactCreateSchema.partial();

// ── Opportunity Schemas ───────────────────────────────────────

const stageValues = OPPORTUNITY_STAGES.map((s) => s.value) as [string, ...string[]];

export const opportunityCreateSchema = z.object({
  name: z.string().min(1, 'Opportunity name is required'),
  amount: z.number().nonnegative().optional(),
  stage: z.enum(stageValues).default('prospecting'),
  probability: z.number().int().min(0).max(100).optional(),
  closeDate: z.string().optional(),
  description: z.string().optional(),
  accountId: z.string().optional(),
  contactId: z.string().optional(),
});

export const opportunityUpdateSchema = opportunityCreateSchema.partial();

// ── Activity Schema ───────────────────────────────────────────

export const activityCreateSchema = z.object({
  type: z.enum(ACTIVITY_TYPES),
  subject: z.string().optional(),
  body: z.string().optional(),
  entityType: z.enum(ENTITY_TYPES),
  entityId: z.string().min(1, 'Entity ID is required'),
  metadata: z.string().optional(),
});

// ── List Query Schema ─────────────────────────────────────────

export const listQuerySchema = z.object({
  search: z.string().optional(),
  sort: z.string().optional(),
  order: z.enum(['asc', 'desc']).optional().default('desc'),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});

// ── Inferred Input Types ──────────────────────────────────────

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type AccountCreateInput = z.infer<typeof accountCreateSchema>;
export type AccountUpdateInput = z.infer<typeof accountUpdateSchema>;
export type ContactCreateInput = z.infer<typeof contactCreateSchema>;
export type ContactUpdateInput = z.infer<typeof contactUpdateSchema>;
export type OpportunityCreateInput = z.infer<typeof opportunityCreateSchema>;
export type OpportunityUpdateInput = z.infer<typeof opportunityUpdateSchema>;
export type ActivityCreateInput = z.infer<typeof activityCreateSchema>;
export type ListQueryInput = z.infer<typeof listQuerySchema>;

// ── Full Entity Types (with DB fields) ────────────────────────

export type User = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  avatarUrl: string | null;
  createdAt: string;
};

export type Account = AccountCreateInput & {
  id: string;
  ownerId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Contact = ContactCreateInput & {
  id: string;
  ownerId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Opportunity = OpportunityCreateInput & {
  id: string;
  ownerId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Activity = ActivityCreateInput & {
  id: string;
  userId: string | null;
  createdAt: string;
};

// ── API Response Envelope ─────────────────────────────────────

export type ApiResponse<T> =
  | {
      data: T;
      error: null;
      meta?: { total: number; page: number; limit: number };
    }
  | {
      data: null;
      error: { message: string; code: string; details?: unknown };
      meta?: never;
    };

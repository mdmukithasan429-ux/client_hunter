/**
 * ClientHunter AI - Common Type Definitions & Enums
 * Every "enum" is a TypeScript const object plus a matching union type, with
 * plain String Prisma columns (matching @default values) underneath — this
 * keeps the domain types identical across databases and serializes cleanly
 * over the API.
 */

export const EmailVerificationStatus = {
  UNVERIFIED: 'UNVERIFIED',
  VERIFIED: 'VERIFIED',
  CATCH_ALL: 'CATCH_ALL',
  INVALID: 'INVALID',
} as const;

export type EmailVerificationStatus = typeof EmailVerificationStatus[keyof typeof EmailVerificationStatus];

/** Billing plan a user is currently on (User.plan / Subscription.plan). */
export const PlanType = {
  FREE: 'FREE',
  PRO: 'PRO',
  ENTERPRISE: 'ENTERPRISE',
} as const;

export type PlanType = typeof PlanType[keyof typeof PlanType];

/** Subscription state stored on the User row (User.subStatus). */
export const SubStatus = {
  ACTIVE: 'ACTIVE',
  EXPIRED: 'EXPIRED',
  PENDING: 'PENDING',
} as const;

export type SubStatus = typeof SubStatus[keyof typeof SubStatus];

/** Lifecycle state of an individual Subscription request row. */
export const SubscriptionStatus = {
  PENDING: 'PENDING',
  ACTIVE: 'ACTIVE',
  REJECTED: 'REJECTED',
  EXPIRED: 'EXPIRED',
} as const;

export type SubscriptionStatus = typeof SubscriptionStatus[keyof typeof SubscriptionStatus];

/** Supported payment channels for a subscription request. */
export const PaymentMethod = {
  BKASH: 'bkash',
  NAGAD: 'nagad',
  GATEWAY: 'gateway',
} as const;

export type PaymentMethod = typeof PaymentMethod[keyof typeof PaymentMethod];

/** CRM pipeline stages stored on Lead.pipelineStage. */
export const PipelineStage = {
  DISCOVERED: 'discovered',
  QUALIFIED: 'qualified',
  CONTACTED: 'contacted',
  WON: 'won',
} as const;

export type PipelineStage = typeof PipelineStage[keyof typeof PipelineStage];

/** Authenticated principal attached to `req.user` by the auth middlewares. */
export interface AuthUser {
  id: string;
  email: string;
  name?: string | null;
  plan: string;
  subStatus: string;
  subExpiresAt?: Date | null;
  /** Display admin flag (DB flag, ADMIN_EMAILS allowlist, or dev fallback). */
  isAdmin?: boolean;
  /** Strict admin flag from DB/allowlist only (no dev fallback) — ownership bypass. */
  isAdminDb?: boolean;
  disabled?: boolean;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

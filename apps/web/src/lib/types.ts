export type VerificationStatus = "VERIFIED" | "CATCH_ALL" | "UNVERIFIED" | "INVALID" | string;

export type PipelineStage = "discovered" | "qualified" | "contacted" | "won";

export interface Lead {
  id: string;
  name: string;
  jobTitle?: string | null;
  company: string;
  email?: string | null;
  phone?: string | null;
  location?: string | null;
  region?: string | null;
  industry?: string | null;
  companySize?: string | null;
  domain?: string | null;
  linkedinUrl?: string | null;
  sourcePlatform?: string | null;
  verificationStatus?: VerificationStatus | null;
  confidence?: number | null;
  intentSignal?: string | null;
  intentCategory?: string | null;
  seniority?: string | null;
  pipelineStage?: string | null;
  createdAt?: string | null;
}

export interface AuthUser {
  id: string;
  email: string;
  name?: string | null;
  plan: string;
  subStatus: string;
  subExpiresAt?: string | null;
  isAdmin?: boolean;
}

export interface AuthResponse {
  user: AuthUser;
  token: string;
}

export interface SubscriptionRecord {
  id: string;
  userId: string;
  plan: string;
  amount: number;
  paymentMethod: string;
  transactionId: string;
  status: string;
  startsAt?: string | null;
  expiresAt?: string | null;
  createdAt?: string | null;
}

export interface SubscriptionStatus {
  plan: string;
  subStatus: string;
  subExpiresAt?: string | null;
  remainingDays: number;
  history: SubscriptionRecord[];
}

export type DashboardTab = "discovery" | "pipeline" | "analytics" | "subscription";
export type PaymentMethod = "bkash" | "nagad" | "gateway";
export type SubscriptionPlan = "PRO" | "ENTERPRISE";

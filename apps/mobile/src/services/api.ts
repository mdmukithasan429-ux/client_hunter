import { Platform } from 'react-native';
import {
  clearAuth,
  getDemoUsers,
  getSession,
  getSubscriptionStatus,
  getToken,
  saveDemoUser,
  saveSession,
  saveSubscriptionStatus,
  type AuthUser,
} from './storage';

export type { AuthUser } from './storage';

/* -------------------------------------------------------------------------- */
/* Base URL                                                                   */
/* -------------------------------------------------------------------------- */

const DEFAULT_ORIGIN = Platform.OS === 'android' ? 'http://10.0.2.2:5001' : 'http://localhost:5001';

/**
 * Accepts an origin (`http://localhost:5001`), a base with trailing slash, or a
 * full `/api/vN` path, and always returns a single clean `/api/v1` base.
 */
export function normalizeBaseUrl(input?: string | null): string {
  let base = (input && input.trim()) || DEFAULT_ORIGIN;
  if (!/^https?:\/\//i.test(base)) base = `http://${base}`;
  base = base.replace(/\/+$/, '');
  base = base.replace(/\/api\/v\d+$/i, '');
  return `${base}/api/v1`;
}

export const API_BASE_URL = normalizeBaseUrl(process.env.EXPO_PUBLIC_API_URL);

/* -------------------------------------------------------------------------- */
/* Errors + helpers                                                           */
/* -------------------------------------------------------------------------- */

export class ApiError extends Error {
  status: number;
  payload?: unknown;

  constructor(message: string, status = 0, payload?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.payload = payload;
  }
}

function extractMessage(json: unknown): string {
  if (!json) return '';
  if (typeof json === 'string') return json;
  if (typeof json !== 'object') return '';
  const obj = json as Record<string, unknown>;
  const nested = obj.error;
  const candidates = [
    obj.message,
    obj.msg,
    obj.detail,
    nested && typeof nested === 'object' ? (nested as Record<string, unknown>).message : undefined,
    nested,
  ];
  for (const value of candidates) {
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return '';
}

/** Unwrap the backend's common `{ data: ... }` / `{ data: { data: ... } }` envelopes. */
function unwrap<T>(json: unknown): T {
  if (json && typeof json === 'object' && 'data' in json) {
    const outer = (json as Record<string, unknown>).data;
    if (outer && typeof outer === 'object' && 'data' in outer) {
      return (outer as Record<string, unknown>).data as T;
    }
    return outer as T;
  }
  return json as T;
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  token?: string | null;
};

async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body } = options;
  const token = options.token !== undefined ? options.token : await getToken();

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) {
    headers.Authorization = `Bearer ${token}`;
    // Cookies are not persisted by RN fetch, but sending the token as a cookie
    // keeps parity with the web backend where that header is honoured.
    if (Platform.OS !== 'web') headers.Cookie = `token=${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      credentials: 'include',
    });
  } catch (error) {
    throw new ApiError('Network unavailable', 0, error);
  }

  let json: unknown = null;
  try {
    json = await response.json();
  } catch {
    // Empty or non-JSON response; handled below.
  }

  if (!response.ok) {
    throw new ApiError(extractMessage(json) || `Request failed (${response.status})`, response.status, json);
  }
  return unwrap<T>(json);
}

/* -------------------------------------------------------------------------- */
/* Public leads API (unchanged behaviour, now token-aware)                    */
/* -------------------------------------------------------------------------- */

export type ApiLead = {
  id: string;
  name: string;
  jobTitle?: string | null;
  company: string;
  email?: string | null;
  phone?: string | null;
  location?: string | null;
  industry?: string | null;
  companySize?: string | null;
  intentSignal?: string | null;
  confidence?: number | null;
  pipelineStage?: string | null;
  notes?: string | null;
  saved?: boolean | null;
  verificationStatus?: string | null;
  sourcePlatform?: string | null;
  linkedinUrl?: string | null;
  domain?: string | null;
  createdAt?: string;
};

export async function fetchLeads(): Promise<ApiLead[]> {
  const json = await apiFetch<unknown>('/leads?limit=50');
  if (Array.isArray(json)) return json as ApiLead[];
  if (json && typeof json === 'object') {
    const obj = json as Record<string, unknown>;
    if (Array.isArray(obj.data)) return obj.data as ApiLead[];
    if (Array.isArray(obj.leads)) return obj.leads as ApiLead[];
  }
  return [];
}

export async function fetchHealth(customBaseUrl?: string): Promise<boolean> {
  try {
    const base = customBaseUrl?.trim() ? normalizeBaseUrl(customBaseUrl) : API_BASE_URL;
    const response = await fetch(`${base}/health`);
    return response.ok;
  } catch {
    return false;
  }
}

/* -------------------------------------------------------------------------- */
/* Demo fallback                                                              */
/* -------------------------------------------------------------------------- */

/**
 * Offline demo fallback: when the API is unreachable (network error, 404 or
 * 501), the mobile app falls back to a local demo session so screens stay
 * explorable without a backend. Set EXPO_PUBLIC_DEMO_AUTH=false to surface
 * raw API errors instead.
 */
const DEMO_FALLBACK = (process.env.EXPO_PUBLIC_DEMO_AUTH || 'true').toLowerCase() !== 'false';

function canUseDemoFallback(error: unknown): boolean {
  return (
    DEMO_FALLBACK &&
    error instanceof ApiError &&
    (error.status === 0 || error.status === 404 || error.status === 501)
  );
}

export function isDuplicateEmail(error: unknown): boolean {
  if (!(error instanceof ApiError)) return false;
  if (error.status === 409) return true;
  return /already\s+(exists|registered|in use)|duplicate|unique constraint|ইমেইল.{0,20}(আছে|নিবন্ধিত)/i.test(error.message);
}

export function friendlyAuthError(error: unknown, mode: 'login' | 'register'): string {
  if (isDuplicateEmail(error)) {
    return 'এই ইমেইলটি ইতিমধ্যে নিবন্ধিত। This email is already registered — please sign in instead.';
  }
  if (error instanceof ApiError && error.status === 0) {
    return 'নেটওয়ার্ক উপলব্ধ নয়। Network unavailable — check your connection and API URL.';
  }
  if (error instanceof ApiError && (error.status === 400 || error.status === 401)) {
    return mode === 'login'
      ? 'ইমেইল বা পাসওয়ার্ড ভুল। Invalid email or password.'
      : 'অনুগ্রহ করে তথ্য পর্যালোচনা করুন। Please check your details.';
  }
  if (error instanceof Error && error.message) return error.message;
  return 'কিছু একটা ভুল হয়েছে। Something went wrong — please try again.';
}

/* -------------------------------------------------------------------------- */
/* Auth API                                                                   */
/* -------------------------------------------------------------------------- */

export type AuthResult = { token: string; user: AuthUser };

function normalizeAuthResult(raw: unknown, email: string, name?: string): AuthResult {
  if (!raw || typeof raw !== 'object') throw new ApiError('Invalid auth response', 502, raw);
  const obj = raw as Record<string, unknown>;
  const token = obj.token || obj.accessToken || obj.access_token || obj.session;
  const tokenValue =
    typeof token === 'string'
      ? token
      : token && typeof token === 'object'
      ? String((token as Record<string, unknown>).token || '')
      : '';
  if (!tokenValue) throw new ApiError('Auth response is missing a token', 502, raw);

  const userValue = (obj.user || obj.account || obj) as Record<string, unknown>;
  const user: AuthUser = {
    id: String(userValue.id || 'usr_demo'),
    name: String(userValue.name || name || email.split('@')[0] || 'Workspace'),
    email: String(userValue.email || email),
    plan: (userValue.plan as string) || undefined,
    isAdmin: Boolean(userValue.isAdmin),
    credits: typeof userValue.credits === 'number' ? userValue.credits : undefined,
  };
  return { token: tokenValue, user };
}

async function demoLogin(email: string, _password: string): Promise<AuthResult> {
  const users = await getDemoUsers();
  const existing = users.find((user) => user.email.toLowerCase() === email.toLowerCase());
  const user: AuthUser =
    existing ||
    {
      id: `usr_${Date.now()}`,
      name: email.split('@')[0] || 'Workspace',
      email,
      plan: 'free',
      credits: 500,
    };
  if (!existing) await saveDemoUser(user);
  return { token: `demo.${Date.now()}`, user };
}

async function demoRegister(name: string, email: string, _password: string): Promise<AuthResult> {
  const users = await getDemoUsers();
  if (users.some((user) => user.email.toLowerCase() === email.toLowerCase())) {
    throw new ApiError('This email is already registered', 409);
  }
  const user: AuthUser = {
    id: `usr_${Date.now()}`,
    name,
    email,
    plan: 'free',
    // Password is intentionally never persisted in demo mode.
    credits: 0,
  };
  await saveDemoUser(user);
  return { token: `demo.${Date.now()}`, user };
}

export const authApi = {
  async login(email: string, password: string): Promise<AuthResult> {
    try {
      const raw = await apiFetch<unknown>('/auth/login', {
        method: 'POST',
        body: { email, password },
        token: null,
      });
      return normalizeAuthResult(raw, email);
    } catch (error) {
      if (canUseDemoFallback(error)) return demoLogin(email, password);
      throw error;
    }
  },

  async register(name: string, email: string, password: string): Promise<AuthResult> {
    try {
      const raw = await apiFetch<unknown>('/auth/register', {
        method: 'POST',
        body: { name, email, password },
        token: null,
      });
      return normalizeAuthResult(raw, email, name);
    } catch (error) {
      if (canUseDemoFallback(error)) return demoRegister(name, email, password);
      throw error;
    }
  },

  async me(token?: string): Promise<AuthUser> {
    try {
      const raw = await apiFetch<unknown>('/auth/me', { token });
      if (raw && typeof raw === 'object') {
        const obj = raw as Record<string, unknown>;
        return {
          id: String(obj.id || 'usr_demo'),
          name: String(obj.name || ''),
          email: String(obj.email || ''),
          plan: obj.plan as string | undefined,
          isAdmin: Boolean(obj.isAdmin),
          credits: typeof obj.credits === 'number' ? obj.credits : undefined,
        };
      }
      throw new ApiError('Invalid profile response', 502, raw);
    } catch (error) {
      if (canUseDemoFallback(error)) {
        const session = await getSession();
        if (session?.user) return session.user;
      }
      throw error;
    }
  },

  /** Persist a successful login/register result. */
  async persist(result: AuthResult): Promise<void> {
    await saveSession({ token: result.token, user: result.user });
  },

  async logout(): Promise<void> {
    await clearAuth();
  },
};

/* -------------------------------------------------------------------------- */
/* Subscription API                                                           */
/* -------------------------------------------------------------------------- */

export type SubscriptionPlan = 'free' | 'pro';
export type PaymentMethod = 'bKash' | 'Nagad';

export type SubscriptionStatus = {
  plan: SubscriptionPlan | string;
  status: string;
  requestId?: string;
  transactionId?: string;
  method?: string;
  note?: string;
  updatedAt?: string;
};

export type SubscriptionRequestInput = {
  plan: SubscriptionPlan;
  method: PaymentMethod;
  transactionId: string;
};

function normalizeSubscriptionStatus(raw: unknown): SubscriptionStatus {
  if (!raw || typeof raw !== 'object') return { plan: 'free', status: 'active' };
  const obj = raw as Record<string, unknown>;
  const current = (obj.subscription || obj.current || obj) as Record<string, unknown>;
  return {
    plan: String(current.plan || current.planName || obj.plan || 'free'),
    status: String(current.status || current.subStatus || obj.status || obj.subStatus || 'active'),
    requestId: current.requestId ? String(current.requestId) : undefined,
    transactionId: current.transactionId ? String(current.transactionId) : undefined,
    method: current.method ? String(current.method) : undefined,
    note: current.note ? String(current.note) : undefined,
    updatedAt: current.updatedAt ? String(current.updatedAt) : undefined,
  };
}

export const subscriptionApi = {
  async request(input: SubscriptionRequestInput, token?: string | null): Promise<SubscriptionStatus> {
    try {
      const raw = await apiFetch<unknown>('/subscriptions/request', {
        method: 'POST',
        // Backend contract: { transactionId, paymentMethod: 'bkash'|'nagad'|'gateway', plan: 'PRO'|'ENTERPRISE' }
        body: {
          transactionId: input.transactionId,
          paymentMethod: input.method.toLowerCase(),
          plan: input.plan.toUpperCase() === 'ENTERPRISE' ? 'ENTERPRISE' : 'PRO',
        },
        token,
      });
      const status = normalizeSubscriptionStatus(raw);
      await saveSubscriptionStatus(status as unknown as Record<string, unknown>);
      return status;
    } catch (error) {
      if (canUseDemoFallback(error)) {
        const status: SubscriptionStatus = {
          plan: 'pro',
          status: 'pending',
          transactionId: input.transactionId,
          method: input.method,
          note: 'Demo request saved locally. Backend verification is pending.',
          updatedAt: new Date().toISOString(),
        };
        await saveSubscriptionStatus(status as unknown as Record<string, unknown>);
        return status;
      }
      throw error;
    }
  },

  async status(token?: string | null): Promise<SubscriptionStatus> {
    try {
      const raw = await apiFetch<unknown>('/subscriptions/status', { token });
      const status = normalizeSubscriptionStatus(raw);
      await saveSubscriptionStatus(status as unknown as Record<string, unknown>);
      return status;
    } catch (error) {
      if (canUseDemoFallback(error)) {
        const cached = await getSubscriptionStatus();
        return cached ? normalizeSubscriptionStatus(cached) : { plan: 'free', status: 'active' };
      }
      throw error;
    }
  },
};

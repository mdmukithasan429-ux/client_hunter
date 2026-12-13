import type {
  AdminStats,
  AdminUser,
  AuthResponse,
  AuthUser,
  Lead,
  PagedResult,
  PipelineStage,
  SubscriptionPlan,
  SubscriptionRecord,
  SubscriptionStatus,
  PaymentMethod,
} from "./types";

function normalizeBase(input: string): string {
  const trimmed = input.trim().replace(/\/+$/, "");
  if (!trimmed || trimmed === "/api/v1") return "/api/v1";
  return trimmed.replace(/\/api\/v\d+$/i, "") + "/api/v1";
}

/**
 * Resolve the API base URL dynamically at call time:
 * - Uses NEXT_PUBLIC_API_URL when explicitly configured (e.g. external Render API).
 * - Uses same-origin `/api/v1` in production browsers so Vercel deployments work out of the box.
 * - Falls back to `http://localhost:5001/api/v1` for local development.
 */
export function getApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (configured) return normalizeBase(configured);
  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (host !== "localhost" && host !== "127.0.0.1") {
      return "/api/v1";
    }
  }
  return "http://localhost:5001/api/v1";
}

export const API_BASE_URL = normalizeBase(
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001/api/v1",
);

export const AUTH_HINT_KEY = "leadpulse_auth";

export class ApiError extends Error {
  readonly status: number;
  readonly payload: unknown;

  constructor(message: string, status = 0, payload?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.payload = payload;
  }
}

interface ApiEnvelope<T = unknown> {
  success?: boolean;
  message?: string;
  data?: T;
  meta?: Record<string, unknown>;
  errors?: Array<{ field?: string; message?: string }>;
}

function errorMessage(payload: unknown, fallback: string): string {
  if (payload && typeof payload === "object") {
    const record = payload as Record<string, unknown>;
    if (typeof record.message === "string" && record.message.trim()) return record.message;
    if (Array.isArray(record.errors) && record.errors.length > 0) {
      const first = record.errors[0] as { message?: string; field?: string };
      if (first?.message) return first.field ? `${first.field}: ${first.message}` : first.message;
    }
  }
  return fallback;
}

type ApiInit = RequestInit & { timeoutMs?: number };

/** Bearer token for cross-origin deployments (where Lax cookies won't send on fetch). Tab-scoped storage only. */
export const AUTH_TOKEN_SESSION_KEY = "leadpulse_token";

function getStoredBearerToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const sessionToken = window.sessionStorage.getItem(AUTH_TOKEN_SESSION_KEY);
    if (sessionToken?.trim()) return sessionToken.trim();
    // Legacy migration: tokens persisted by older builds in the localStorage
    // hint are honored until the next login/logout rewrites storage.
    const raw = window.localStorage.getItem(AUTH_HINT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { token?: unknown };
    return typeof parsed?.token === "string" && parsed.token.trim() ? parsed.token.trim() : null;
  } catch {
    return null;
  }
}

async function apiFetchMeta<T>(path: string, init: ApiInit = {}): Promise<{ data: T; meta?: Record<string, unknown> }> {
  const { timeoutMs = 15000, ...requestInit } = init;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const bearerToken = getStoredBearerToken();
  let response: Response;
  try {
    response = await fetch(`${getApiBaseUrl()}${path}`, {
      ...requestInit,
      signal: controller.signal,
      credentials: "include",
      headers: {
        Accept: "application/json",
        ...(bearerToken ? { Authorization: `Bearer ${bearerToken}` } : {}),
        ...(requestInit.body ? { "Content-Type": "application/json" } : {}),
        ...requestInit.headers,
      },
      cache: "no-store",
    });
  } catch (cause) {
    const timedOut = cause instanceof DOMException && cause.name === "AbortError";
    throw new ApiError(
      timedOut ? "Request timed out. Please try again." : "Network unavailable. Is the API running on port 5001?",
      0,
      cause,
    );
  } finally {
    clearTimeout(timer);
  }
  const payload = (await response.json().catch(() => null)) as ApiEnvelope<T> | null;
  if (!response.ok) {
    throw new ApiError(errorMessage(payload, `Request failed (${response.status}).`), response.status, payload);
  }
  return { data: (payload?.data ?? payload) as T, meta: payload?.meta };
}

async function apiFetch<T>(path: string, init: ApiInit = {}): Promise<T> {
  const { timeoutMs = 15000, ...requestInit } = init;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const bearerToken = getStoredBearerToken();
  let response: Response;
  try {
    response = await fetch(`${getApiBaseUrl()}${path}`, {
      ...requestInit,
      signal: controller.signal,
      credentials: "include",
      headers: {
        Accept: "application/json",
        ...(bearerToken ? { Authorization: `Bearer ${bearerToken}` } : {}),
        ...(requestInit.body ? { "Content-Type": "application/json" } : {}),
        ...requestInit.headers,
      },
      cache: "no-store",
    });
  } catch (cause) {
    const timedOut = cause instanceof DOMException && cause.name === "AbortError";
    throw new ApiError(
      timedOut ? "Request timed out. Please try again." : "Network unavailable. Is the API running on port 5001?",
      0,
      cause,
    );
  } finally {
    clearTimeout(timer);
  }

  const payload = (await response.json().catch(() => null)) as ApiEnvelope<T> | null;
  if (!response.ok) {
    throw new ApiError(
      errorMessage(payload, `Request failed (${response.status}).`),
      response.status,
      payload,
    );
  }
  return ((payload?.data ?? payload) ?? undefined) as T;
}

export function hasSessionHint(): boolean {
  return typeof window !== "undefined" && Boolean(window.localStorage.getItem(AUTH_HINT_KEY));
}

export function saveSessionHint(session: AuthResponse): void {
  // The localStorage hint carries only the email (existence check). The JWT
  // for cross-origin Bearer fallback lives in sessionStorage (tab-scoped,
  // cleared on tab close/logout) — never in localStorage. Same-origin
  // deployments authenticate via the HTTP-only cookie regardless.
  window.localStorage.setItem(
    AUTH_HINT_KEY,
    JSON.stringify({ email: session.user.email }),
  );
  try {
    window.sessionStorage.setItem(AUTH_TOKEN_SESSION_KEY, session.token);
  } catch {
    // Storage unavailable — cookie auth still applies same-origin.
  }
}

export function clearSessionHint(): void {
  window.localStorage.removeItem(AUTH_HINT_KEY);
  try {
    window.sessionStorage.removeItem(AUTH_TOKEN_SESSION_KEY);
  } catch {
    // Storage unavailable; nothing else to clear.
  }
}

export const authApi = {
  async login(email: string, password: string): Promise<AuthResponse> {
    const result = await apiFetch<AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
    });
    saveSessionHint(result);
    return result;
  },

  async register(name: string, email: string, password: string): Promise<AuthResponse> {
    const result = await apiFetch<AuthResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: name.trim() || undefined,
        email: email.trim().toLowerCase(),
        password,
      }),
    });
    saveSessionHint(result);
    return result;
  },

  async forgotPassword(email: string): Promise<void> {
    await apiFetch("/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email: email.trim().toLowerCase() }),
    });
  },

  async resetPassword(token: string, password: string): Promise<void> {
    await apiFetch("/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ token: token.trim(), password }),
    });
  },

  async me(): Promise<AuthUser> {
    return apiFetch<AuthUser>("/auth/me");
  },

  async exchangeOAuthCode(code: string): Promise<AuthResponse> {
    const result = await apiFetch<AuthResponse>("/auth/google/exchange", {
      method: "POST",
      body: JSON.stringify({ code }),
    });
    saveSessionHint(result);
    return result;
  },

  async logout(): Promise<void> {
    try {
      await apiFetch("/auth/logout", { method: "POST" });
    } finally {
      clearSessionHint();
    }
  },
};

export interface LeadListResult {
  leads: Lead[];
  total: number;
}

export async function fetchLeads(limit = 100): Promise<LeadListResult> {
  const payload = await apiFetch<Lead[] | { data?: Lead[] }>(`/leads?limit=${limit}`);
  const leads = Array.isArray(payload) ? payload : (payload.data ?? []);
  return { leads, total: leads.length };
}

export interface ScanInput {
  userId: string;
  query: string;
  platform: string;
  maxResults?: number;
  excludeUrls?: string[];
}

export async function scanLeads(input: ScanInput): Promise<Lead[]> {
  const data = await apiFetch<{ leads?: Lead[] }>("/leads/scan", {
    timeoutMs: 90000,
    method: "POST",
    body: JSON.stringify({
      userId: input.userId,
      query: input.query || undefined,
      platform: input.platform,
      maxResults: input.maxResults ?? 25,
      excludeUrls: input.excludeUrls ?? [],
    }),
  });
  return data.leads ?? [];
}

export const subscriptionApi = {
  async adminList(): Promise<SubscriptionRecord[]> {
    const data = await apiFetch<SubscriptionRecord[]>("/subscriptions/admin/list");
    return Array.isArray(data) ? data : [];
  },

  async adminAction(id: string, action: "approve" | "reject"): Promise<unknown> {
    return apiFetch(`/subscriptions/admin/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ action }),
    });
  },

  async status(): Promise<SubscriptionStatus> {
    return apiFetch<SubscriptionStatus>("/subscriptions/status");
  },

  async request(input: {
    transactionId: string;
    paymentMethod: PaymentMethod;
    plan: SubscriptionPlan;
  }): Promise<unknown> {
    return apiFetch("/subscriptions/request", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },
};

export const chatApi = {
  async send(message: string, history: Array<{ role: string; content: string }>): Promise<string> {
    const data = await apiFetch<{ reply?: string }>("/chat", {
      method: "POST",
      body: JSON.stringify({ message, history }),
      timeoutMs: 30000,
    });
    return data.reply ?? "";
  },
};

export interface LeadInput {
  name: string;
  company: string;
  jobTitle?: string;
  email?: string;
  phone?: string;
  location?: string;
  industry?: string;
  companySize?: string;
  intentSignal?: string;
  confidence?: number;
  pipelineStage?: PipelineStage;
  notes?: string;
  saved?: boolean;
  sourcePlatform?: string;
  linkedinUrl?: string;
  domain?: string;
}

/** CRM lead CRUD + bulk operations (ownership-scoped server-side for signed-in users). */
export const leadsApi = {
  async create(input: LeadInput): Promise<Lead> {
    return apiFetch<Lead>("/leads", { method: "POST", body: JSON.stringify(input) });
  },
  async update(id: string, patch: Partial<LeadInput>): Promise<Lead> {
    return apiFetch<Lead>(`/leads/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
  },
  async remove(id: string): Promise<void> {
    await apiFetch(`/leads/${encodeURIComponent(id)}`, { method: "DELETE" });
  },
  async bulk(
    ids: string[],
    action: "delete" | "stage" | "save" | "unsave",
    stage?: PipelineStage,
  ): Promise<{ action: string; count: number; ids: string[] }> {
    return apiFetch("/leads/bulk", {
      method: "POST",
      body: JSON.stringify({ ids, action, stage }),
    });
  },
};

export interface AdminUserListParams {
  q?: string;
  page?: number;
  limit?: number;
}

/** Admin dashboard APIs (server enforces admin via ADMIN_EMAILS allowlist / DB isAdmin flag). */
export const adminApi = {
  async stats(): Promise<AdminStats> {
    return apiFetch<AdminStats>("/admin/stats");
  },
  async users(params: AdminUserListParams = {}): Promise<PagedResult<AdminUser>> {
    const qs = new URLSearchParams();
    if (params.q) qs.set("q", params.q);
    qs.set("page", String(params.page ?? 1));
    qs.set("limit", String(params.limit ?? 15));
    const { data, meta } = await apiFetchMeta<AdminUser[]>(`/admin/users?${qs.toString()}`);
    return {
      data: Array.isArray(data) ? data : [],
      total: Number(meta?.total ?? 0),
      page: Number(meta?.page ?? params.page ?? 1),
      limit: Number(meta?.limit ?? params.limit ?? 15),
      totalPages: Number(meta?.totalPages ?? 1),
    };
  },
  async createUser(input: {
    name?: string;
    email: string;
    password: string;
    plan?: string;
    credits?: number;
    isAdmin?: boolean;
  }): Promise<AdminUser> {
    return apiFetch<AdminUser>("/admin/users", { method: "POST", body: JSON.stringify(input) });
  },
  async updateUser(
    id: string,
    patch: { name?: string; plan?: string; credits?: number; isAdmin?: boolean; disabled?: boolean },
  ): Promise<AdminUser> {
    return apiFetch<AdminUser>(`/admin/users/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
  },
  async deleteUser(id: string): Promise<void> {
    await apiFetch(`/admin/users/${encodeURIComponent(id)}`, { method: "DELETE" });
  },
  async subscriptions(
    params: { status?: string; page?: number; limit?: number } = {},
  ): Promise<PagedResult<SubscriptionRecord>> {
    const qs = new URLSearchParams();
    if (params.status && params.status !== "ALL") qs.set("status", params.status);
    qs.set("page", String(params.page ?? 1));
    qs.set("limit", String(params.limit ?? 15));
    const { data, meta } = await apiFetchMeta<SubscriptionRecord[]>(`/admin/subscriptions?${qs.toString()}`);
    return {
      data: Array.isArray(data) ? data : [],
      total: Number(meta?.total ?? 0),
      page: Number(meta?.page ?? params.page ?? 1),
      limit: Number(meta?.limit ?? params.limit ?? 15),
      totalPages: Number(meta?.totalPages ?? 1),
    };
  },
  async subscriptionAction(id: string, action: "approve" | "reject"): Promise<unknown> {
    return apiFetch(`/admin/subscriptions/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify({ action }),
    });
  },
};

export function friendlyAuthError(error: unknown, mode: "login" | "register"): string {
  if (error instanceof ApiError) {
    if (error.status === 409) {
      return "This email is already registered. Please sign in instead.";
    }
    if (error.status === 401) {
      return mode === "login"
        ? "Invalid email or password."
        : "Please check your details and try again.";
    }
    if (error.status === 0) return error.message;
    return error.message;
  }
  return "Something went wrong. Please try again.";
}

import type {
  AuthResponse,
  AuthUser,
  Lead,
  SubscriptionPlan,
  SubscriptionRecord,
  SubscriptionStatus,
  PaymentMethod,
} from "./types";

const DEFAULT_API_ORIGIN =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001/api/v1";

function normalizeBase(input: string): string {
  const trimmed = input.trim().replace(/\/+$/, "");
  return trimmed.replace(/\/api\/v\d+$/i, "") + "/api/v1";
}

export const API_BASE_URL = normalizeBase(DEFAULT_API_ORIGIN);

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

async function apiFetch<T>(path: string, init: ApiInit = {}): Promise<T> {
  const { timeoutMs = 15000, ...requestInit } = init;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...requestInit,
      signal: controller.signal,
      credentials: "include",
      headers: {
        Accept: "application/json",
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
  window.localStorage.setItem(
    AUTH_HINT_KEY,
    JSON.stringify({ token: session.token, email: session.user.email }),
  );
}

export function clearSessionHint(): void {
  window.localStorage.removeItem(AUTH_HINT_KEY);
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

import AsyncStorage from '@react-native-async-storage/async-storage';

const TOKEN_KEY = 'leadpulse_auth_token';
const SESSION_KEY = 'leadpulse_auth_session';
const DEMO_USERS_KEY = 'leadpulse_demo_users';
const SUBSCRIPTION_KEY = 'leadpulse_subscription_status';

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  plan?: string;
  credits?: number;
  isAdmin?: boolean;
  [key: string]: unknown;
};

export type StoredSession = {
  token: string;
  user: AuthUser;
  savedAt: string;
};

async function safeGet(key: string): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(key);
  } catch {
    return null;
  }
}

async function safeSet(key: string, value: string): Promise<void> {
  try {
    await AsyncStorage.setItem(key, value);
  } catch {
    // Storage can be unavailable (private mode / web restrictions). The app
    // still works for the current session, so we never crash on persistence.
  }
}

export async function saveToken(token: string): Promise<void> {
  await safeSet(TOKEN_KEY, token);
}

export async function getToken(): Promise<string | null> {
  return safeGet(TOKEN_KEY);
}

export async function saveSession(session: Omit<StoredSession, 'savedAt'>): Promise<void> {
  await saveToken(session.token);
  await safeSet(SESSION_KEY, JSON.stringify({ ...session, savedAt: new Date().toISOString() }));
}

export async function getSession(): Promise<StoredSession | null> {
  const raw = await safeGet(SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as StoredSession;
  } catch {
    return null;
  }
}

export async function clearAuth(): Promise<void> {
  try {
    await AsyncStorage.multiRemove([TOKEN_KEY, SESSION_KEY]);
  } catch {
    // no-op
  }
}

export async function getDemoUsers(): Promise<AuthUser[]> {
  const raw = await safeGet(DEMO_USERS_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as AuthUser[]) : [];
  } catch {
    return [];
  }
}

export async function saveDemoUser(user: AuthUser): Promise<void> {
  const users = await getDemoUsers();
  const next = users.filter((u) => u.email.toLowerCase() !== user.email.toLowerCase());
  next.push(user);
  await safeSet(DEMO_USERS_KEY, JSON.stringify(next));
}

export async function saveSubscriptionStatus(status: Record<string, unknown>): Promise<void> {
  await safeSet(SUBSCRIPTION_KEY, JSON.stringify(status));
}

export async function getSubscriptionStatus(): Promise<Record<string, unknown> | null> {
  const raw = await safeGet(SUBSCRIPTION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return null;
  }
}

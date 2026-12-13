import { PrismaClient } from '@prisma/client';
import { env } from './env';

declare global {
  // Allow global `prisma` in development to prevent multiple client instances during HMR
  // eslint-disable-next-line no-var
  var prisma: PrismaClient | undefined;
}

// Circuit breaker flag
export let isDbConnected = false;

export function setDbConnected(value: boolean): void {
  isDbConnected = value;
}

export function resolveDatabaseUrl(): string {
  return (
    process.env.NEON_POSTGRES_PRISMA_URL ||
    process.env.NEON_DATABASE_URL ||
    process.env.DATABASE_URL ||
    env.DATABASE_URL ||
    'postgresql://postgres:postgres@localhost:5432/leadpulse_db'
  );
}

const activeDbUrl = resolveDatabaseUrl();
process.env.DATABASE_URL = activeDbUrl;

export const prisma =
  global.prisma ||
  new PrismaClient({
    datasources: activeDbUrl ? { db: { url: activeDbUrl } } : undefined,
    log: env.isDev ? ['error'] : ['error'],
  });

if (env.isDev) {
  global.prisma = prisma;
}

let connectPromise: Promise<boolean> | null = null;
let lastAttemptMs = 0;

/**
 * Lazily ensure Prisma is connected (shared across concurrent requests in
 * serverless runtimes, with a 10s cooldown between failed reconnect attempts).
 */
export async function ensureDbConnected(): Promise<boolean> {
  if (isDbConnected) return true;
  if (connectPromise) return connectPromise;
  const now = Date.now();
  if (lastAttemptMs > 0 && now - lastAttemptMs < 10_000) {
    return false;
  }
  lastAttemptMs = now;
  connectPromise = connectDB().finally(() => {
    connectPromise = null;
  });
  return connectPromise;
}

export async function connectDB(): Promise<boolean> {
  try {
    await prisma.$connect();
    isDbConnected = true;
    console.log('[ok] PostgreSQL database connected successfully via Prisma.');
    return true;
  } catch (error: any) {
    isDbConnected = false;
    console.warn('[warn] DB unreachable - running in in-memory + disk persistence mode.', error?.message || error);
    return false;
  }
}

let reconnectTimer: NodeJS.Timeout | null = null;

/**
 * Keep retrying the DB connection in the background until it succeeds, so a
 * database that starts (or recovers) after boot is picked up automatically
 * instead of leaving the circuit breaker stuck in fallback mode forever.
 */
export function startDbReconnectLoop(intervalMs = 5000): void {
  if (reconnectTimer || isDbConnected) return;
  reconnectTimer = setInterval(async () => {
    if (isDbConnected) {
      if (reconnectTimer) clearInterval(reconnectTimer);
      reconnectTimer = null;
      return;
    }
    console.log('[info] Retrying database connection…');
    const ok = await connectDB();
    if (ok && reconnectTimer) {
      clearInterval(reconnectTimer);
      reconnectTimer = null;
    }
  }, intervalMs);
  reconnectTimer.unref?.();
}

export function stopDbReconnectLoop(): void {
  if (reconnectTimer) {
    clearInterval(reconnectTimer);
    reconnectTimer = null;
  }
}

export async function disconnectDB(): Promise<void> {
  if (!isDbConnected) return;
  try {
    await prisma.$disconnect();
    isDbConnected = false;
    console.log('[info] Database disconnected.');
  } catch (error) {
    console.warn('[warn] Error disconnecting Prisma client:', error);
  }
}

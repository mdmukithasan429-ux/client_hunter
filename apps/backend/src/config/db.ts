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
  return process.env.DATABASE_URL || env.DATABASE_URL || 'file:./dev.db';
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

export async function connectDB(): Promise<void> {
  try {
    await prisma.$connect();
    isDbConnected = true;
    console.log('[ok] SQLite database connected successfully via Prisma.');
  } catch (error: any) {
    isDbConnected = false;
    console.warn('[warn] DB unreachable - running in in-memory + disk persistence mode.', error?.message || error);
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

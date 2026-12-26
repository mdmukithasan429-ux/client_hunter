import dotenv from 'dotenv';
import path from 'path';

// Load environment variables from .env file
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const resolvedDatabaseUrl =
  process.env.NEON_POSTGRES_PRISMA_URL ||
  process.env.NEON_DATABASE_URL ||
  process.env.DATABASE_URL ||
  'postgresql://postgres:postgres@localhost:5432/leadpulse_db';

const resolvedDirectUrl =
  process.env.NEON_DATABASE_URL_UNPOOLED ||
  process.env.NEON_POSTGRES_URL_NON_POOLING ||
  process.env.DIRECT_URL ||
  resolvedDatabaseUrl;

const requiredEnv = ['DATABASE_URL'];
for (const req of requiredEnv) {
  if (!process.env.NEON_POSTGRES_PRISMA_URL && !process.env.NEON_DATABASE_URL && !process.env[req]) {
    console.warn(`[warn] Warning: Missing environment variable: ${req}. Using default fallback.`);
  }
}

const isProd = (process.env.NODE_ENV || 'development') === 'production';
const rawJwtSecret = process.env.JWT_SECRET || '';
if (isProd && (!rawJwtSecret || rawJwtSecret === 'dev-only-secret-change-me' || rawJwtSecret.length < 16)) {
  console.warn('[SECURITY WARNING] JWT_SECRET is weak or unset in production. Set a strong 16+ char secret immediately.');
}

const frontendOrigin = (() => {
  try {
    return process.env.FRONTEND_URL ? new URL(process.env.FRONTEND_URL).origin : '';
  } catch {
    return '';
  }
})();

const defaultAllowedOrigins = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'https://lead.codernest.cloud',
  'https://app.codernest.cloud',
  'https://codernest.cloud',
  'https://lead-collect-tool-mu.vercel.app',
  'https://leadtool.codernesthq.online',
  ...(frontendOrigin ? [frontendOrigin] : []),
];

const rawCors = process.env.CORS_ORIGIN || '';
const configuredOrigins = rawCors
  ? rawCors.split(',').map((o) => o.trim()).filter(Boolean)
  : [];

export const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT || '5001', 10),
  API_PREFIX: process.env.API_PREFIX || '/api/v1',
  CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:3000',
  CORS_ORIGINS: Array.from(new Set([...defaultAllowedOrigins, ...configuredOrigins])),
  DATABASE_URL: resolvedDatabaseUrl,
  DIRECT_URL: resolvedDirectUrl,
  JWT_SECRET: rawJwtSecret || 'dev-only-secret-change-me',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  ADMIN_EMAILS: (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean),
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || '',
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET || '',
  GOOGLE_REDIRECT_URI: process.env.GOOGLE_REDIRECT_URI || '',
  FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:3000',
  // Supabase project keys — server-side only. The secret key bypasses RLS and
  // must never be exposed to browsers/mobile clients. The publishable key is
  // safe to distribute but currently unused by the app (Prisma connects directly).
  SUPABASE_URL: (process.env.SUPABASE_URL || '').replace(/\/+$/, ''),
  SUPABASE_PUBLISHABLE_KEY: process.env.SUPABASE_PUBLISHABLE_KEY || '',
  SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY || '',
  REDIS_URL: process.env.REDIS_URL || '',
  PROXYCURL_API_KEY: process.env.PROXYCURL_API_KEY || process.env.NUBELA_API_KEY || '',
  NUBELA_API_KEY: process.env.NUBELA_API_KEY || process.env.PROXYCURL_API_KEY || '',
  PDL_API_KEY: process.env.PDL_API_KEY || '',
  SERPER_API_KEY: process.env.SERPER_API_KEY || '',
  APOLLO_API_KEY: process.env.APOLLO_API_KEY || '',
  TAVILY_API_KEY: process.env.TAVILY_API_KEY || '',
  isDev: (process.env.NODE_ENV || 'development') === 'development',
  isProd: process.env.NODE_ENV === 'production',
};

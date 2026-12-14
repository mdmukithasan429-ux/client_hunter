# ClientHunter Backend — Express + TypeScript API

REST API for ClientHunter AI: lead discovery/enrichment, user accounts, chat, and the bKash/Nagad subscription system. For the full project history, see [`docs/WORK_LOG.md`](../../docs/WORK_LOG.md) at the repo root. Persistence is **Prisma ORM with PostgreSQL** (Supabase pooler URLs; see Environment below); Redis/BullMQ is optional.

## Stack

- **Runtime:** Node.js (ESM-friendly CommonJS build via `tsc`), Express 4
- **Language:** TypeScript (strict)
- **ORM/DB:** Prisma 5 + PostgreSQL via Supabase (`DATABASE_URL` pooled on `:6543?pgbouncer=true`, `DIRECT_URL` direct on `:5432` for migrations)
- **Auth:** bcryptjs password hashing + JWT (Bearer token or HTTP-only `token` cookie), optional Google OAuth2 (`/auth/google`)
- **Validation:** Zod schemas (`src/validations/`)
- **Queue (optional):** BullMQ + Redis — disabled automatically when `REDIS_URL` is empty

## Quick start

```bash
npm install
copy .env.example .env        # Windows (cp on macOS/Linux)
npm run prisma:generate
npm run prisma:push           # syncs schema to the Supabase Postgres database
npm run dev                   # tsx watch → http://localhost:5001/api/v1
```

| Script             | What it does                                      |
| ------------------ | ------------------------------------------------- |
| `npm run dev`      | Dev server with hot reload (`tsx watch`)          |
| `npm run build`    | `prisma generate` + `tsc` → `dist/`               |
| `npm run start`    | Production server from `dist/`                    |
| `npm run test`     | Unit tests (password/JWT/Zod/OAuth helpers, node:test via tsx) |
| `npm run test:auth`| End-to-end auth + subscription lifecycle checks   |
| `npm run prisma:push`    | Sync schema to PostgreSQL (via `DIRECT_URL`)    |
| `npm run prisma:migrate` | Create/apply a migration                        |
| `npm run prisma:studio`  | Open Prisma Studio                                |
| `npm run prisma:seed`    | Seed data                                       |

Health check: `GET http://localhost:5001/api/v1/health`

Optional Redis (BullMQ queue): from the repo root run `docker compose up -d redis`, set `REDIS_URL=redis://localhost:6379` in `.env`, and restart — the boot log confirms `BullMQ Queue "lead-processing-queue" initialised`. Without it, scans run synchronously.

## Environment

| Variable          | Required | Notes                                             |
| ----------------- | -------- | ------------------------------------------------- |
| `DATABASE_URL`    | yes      | Pooled Postgres URL (`:6543?pgbouncer=true`) for the running app |
| `DIRECT_URL`      | yes      | Direct Postgres URL (`:5432`) for Prisma migrations/`db push` |
| `JWT_SECRET`      | prod     | Signing secret — set a strong value in production |
| `JWT_EXPIRES_IN`  | no       | Default `7d`                                      |
| `ADMIN_EMAILS`    | prod     | Comma-separated admin allowlist for subscription approvals (unset = dev fallback) |
| `REDIS_URL`       | no       | Empty = queue disabled, scans run synchronously   |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | no | Google OAuth credentials (enables `/auth/google`) |
| `GOOGLE_REDIRECT_URI` | no     | Explicit OAuth callback URL (default derived from `PORT`/`API_PREFIX`) |
| `FRONTEND_URL`    | no       | Next.js origin the OAuth callback redirects to (default `http://localhost:3000`) |
| `SUPABASE_URL` / `SUPABASE_PUBLISHABLE_KEY` / `SUPABASE_SECRET_KEY` | no | Supabase REST keys (server-side only; secret key bypasses RLS — never expose to clients). Reported as `services.supabase.configured` on `/health` |
| `CORS_ORIGIN`     | no       | Extra allowed origins (comma-separated)           |
| `SERPER_API_KEY`, `TAVILY_API_KEY`, `NUBELA_API_KEY`, `PDL_API_KEY`, `GEMINI_API_KEY`, `APOLLO_API_KEY`, `PROXYCURL_API_KEY` | no | Live enrichment/search/chat providers |

## Data model (`prisma/schema.prisma`)

- **User** — `email` (unique), `password` (bcrypt hash), `credits`, `plan` (`FREE|PRO|ENTERPRISE`), `subStatus` (`ACTIVE|EXPIRED|PENDING`), `subExpiresAt`.
- **Lead** — prospect record (`name`, `jobTitle`, `company`, `email`, `verificationStatus`, `sourcePlatform`, `linkedinUrl`, `domain`) owned by a user.
- **Subscription** — payment request: `userId`, `plan`, `amount`, `paymentMethod` (`bkash|nagad|gateway`), unique `transactionId`, `status` (`PENDING|ACTIVE|REJECTED|EXPIRED`), `startsAt`/`expiresAt`.

> Enum-like fields are plain `String` columns backed by TypeScript const objects in `src/types/index.ts` (`PlanType`, `SubStatus`, `SubscriptionStatus`, `PaymentMethod`) — this keeps domain types identical across databases and serializes cleanly over the API.

## API surface (`/api/v1`)

| Method | Endpoint | Auth | Description |
| ------ | -------- | ---- | ----------- |
| GET | `/health` | – | Liveness + DB status |
| GET/POST/PATCH/DELETE | `/users`, `/users/:id` | admin | User CRUD (admin-only; emails are PII) |
| GET | `/admin/stats` | admin | Platform counters (users/leads/subscriptions/revenue) |
| GET/POST/PATCH/DELETE | `/admin/users`, `/admin/users/:id` | admin | Admin user management: search/paginate, create (bcrypt password), plan/credits/admin/disable, delete (self-guards) |
| GET | `/admin/subscriptions` | admin | All subscription requests (?status=, paginated, with requester) |
| PATCH | `/admin/subscriptions/:id` | admin | Approve/reject (409 unless PENDING) |
| POST | `/leads/bulk` | – (scoped) | Bulk delete/stage/save for CRM toolbar |
| GET/POST/PATCH/DELETE | `/leads`, `/leads/:id` | – (scoped) | CRM lead CRUD — signed-in users are scoped to their own leads; strict admins (DB isAdmin/allowlist) see all |
| GET | `/leads` | – | List leads (DB or fallback store) |
| POST | `/leads/scan` | – | Targeted scan + enrichment + persist |
| GET | `/leads/stream` | – | SSE scan-progress stream |
| POST | `/chat` | – | Nova AI chat (Gemini, 20s upstream timeout) |
| POST | `/auth/register` | – | Sign up → FREE/EXPIRED user + JWT cookie |
| POST | `/auth/login` | – | Sign in → JWT cookie (plan/subStatus claims) |
| POST | `/auth/forgot-password` | – | Request password-reset link (generic response; token stored SHA-256-hashed, 30-min expiry, link logged in dev until an email provider is wired) |
| POST | `/auth/reset-password` | – | Set a new password with the single-use reset token |
| GET | `/auth/apple` | – | Apple sign-in stub → structured 503 (needs Apple Developer OAuth setup) |
| POST | `/auth/logout` | – | Clear cookie |
| GET | `/auth/providers` | – | Enabled OAuth providers (`{ google: boolean, apple: boolean }`) |
| GET | `/auth/google` + `/auth/google/callback` | – | Google OAuth redirect/callback (needs `GOOGLE_CLIENT_ID/SECRET`; signed-out users auto-provision as FREE) |
| POST | `/auth/google/exchange` | – | Exchange single-use OAuth code (from `/auth/success?code=`) → session cookie + token pair |
| GET | `/` | – | API service info (server origin root, outside `API_PREFIX`; see `src/app.ts`) |
| GET | `/auth/me` | required | Current principal |
| POST | `/subscriptions/request` | required | Submit TrxID → PENDING request |
| GET | `/subscriptions/status` | required | Plan, status, remaining days, history |
| GET | `/subscriptions/admin/list` | admin | Admin list — legacy alias of `/admin/subscriptions` (ADMIN_EMAILS allowlist or DB isAdmin) |
| PATCH | `/subscriptions/admin/:id` | admin | Approve (+30 days) / reject |

Error contract: `{ success:false, status, message, errors?|details? }` — validation 400, malformed/oversized JSON body 400/413, duplicate 409, unauthenticated 401, forbidden 403, not found 404.

## Async & resilience behavior

- **Startup:** DB connect is attempted but never blocks HTTP listen; if unreachable, lead flows fall back to an in-memory store persisted to `data/leads.json`.
- **Circuit breaker:** a failed bulk insert flips `isDbConnected` off so later writes go straight to the fallback store.
- **Shutdown:** SIGTERM/SIGINT closes HTTP, then the BullMQ worker and Redis (if any), and always disconnects Prisma (`finally`), with a 10s force-exit guard.
- **Upstream calls:** Serper pagination catches per-page; Gemini chat is raced against a 20s timeout so a hung provider can't hang the client.
- **Responses:** gzip compression on all JSON (lead payloads shrink ~10×); disk fallback writes are serialized through an async write chain so they never block the event loop or interleave.
- **Security:** auth endpoints are rate-limited (15 attempts/min/IP with `X-RateLimit-*` headers); CORS only allows configured origins, localhost (any port) and `*.vercel.app` (no-Origin non-browser clients always pass).
- **DB resilience:** if the initial connection fails, a background reconnect loop retries every 5s until the database is reachable (circuit breaker clears automatically).
- **Queue:** with `REDIS_URL` set, scans enqueue to BullMQ (`lead-processing-queue`, exponential backoff capped at 30s with throttled reconnect/error logging so DNS outages cannot flood the log); without it, scans run synchronously.
- **Scan engine (`services/scraper.service`):** Serper pagination (`num=10`, pages sized to `maxResults`, per-page failures isolated) with a multi-platform broadening pass when a niche query returns <10 results, then a curated-profile supplement so scans never return empty. Parsed results are honest: phones/company-size/seniority only when present in the snippet (never fabricated), confidence is a deterministic evidence score (0.60–0.95), and snippet/guessed emails start `UNVERIFIED`. The BullMQ worker then verifies mailboxes in a pooled pass (single-mailbox SMTP check; catch-all domains report `CATCH_ALL`, never `VERIFIED`) and persists with the same dedupe helper as the sync path. Persistence is idempotent via `@@unique([userId, linkedinUrl])` upserts, and synchronous scan responses carry real DB ids so CRM actions work immediately on fresh results. No provider keys are hardcoded — `SERPER_API_KEY` comes from env only.

## Project layout

```
src/
├── server.ts          bootstrap + graceful shutdown
├── app.ts             CORS, Helmet, cookie-parser, body parsers, routing
├── routes/            health, users, leads, chat, auth, subscriptions, admin
├── controllers/       lead, user, admin, chat, auth, subscription
├── middleware/        auth guards, errorHandler, requestLogger, 404
├── services/          scraper.service (providers), emailVerifier
├── queues/            leadQueue (BullMQ, optional)
├── config/            env, db (Prisma singleton), redis (optional)
├── validations/       Zod schemas (auth, subscriptions, crm + admin)
├── types/             const-object enums + AuthUser + Express Request augmentation
└── utils/             jwt, password, auth (token extraction), google (OAuth), apiResponse, appError, localStore
```

# LeadPulse AI — Complete Work Log

Chronological record of the audit, migration, feature, hardening, and documentation work performed on this codebase. Newest work is appended at the bottom of each phase; commit hashes reference the Git history of [`mdmukithasan429-ux/client_hunter`](https://github.com/mdmukithasan429-ux/client_hunter).

Maintained by **rhasan2026g-cell** (`rhasan2026g@gmail.com`).

---

## Phase 1 — Initial audit & local run (2026-12-11)

- Explored the original static prototype (`index.html`, `dashboard.html`, `css/`, `js/`, `server/`) and ran it locally on `:3000`.
- Deep code audit: frontend/backend config alignment, syntax checks (`node --check`), mojibake/encoding scan.
- Fixes:
  - Removed a hardcoded Serper API key fallback left in backend env config (now env-driven only).
  - Cleaned garbled/mojibake strings across backend sources and UI copy.
  - Added mobile navigation (hamburger) to the landing page; responsive CSS for small screens.
  - Rewrote root/backend READMEs and `.env.example` for the first time.

## Phase 2 — Monorepo restructure: React Native + TypeScript backend + Prisma/SQLite

- Moved the static site into `apps/web-legacy/` and the API into `apps/backend/`.
- Scaffolded **React Native (Expo) + TypeScript** app in `apps/mobile` with navigation, theme, API client, and Landing/Dashboard/Leads/Detail/Settings screens.
- Migrated the backend to **Prisma + SQLite** (`DATABASE_URL="file:./dev.db"`):
  - Replaced Postgres enums with TypeScript const-object enums (SQLite has no native enums).
  - Redis/BullMQ made optional — the server boots and scans synchronously without it.
  - Fixed Prisma error-handler typing and SQLite `skipDuplicates` incompatibility.
- Root workspace scripts (`dev:backend`, `dev:mobile`, `prisma:*`) and deploy configs (`render.yaml`, `vercel.json`) aligned to the new layout.

## Phase 3 — Auth & subscription system (Express/SQLite adaptation)

The requested Next.js/PostgreSQL subscription spec was adapted to the actual stack (Express + TypeScript + Prisma/SQLite), as confirmed with the project owner:

- Prisma schema extended: `User.plan/subStatus/subExpiresAt/password`, `Subscription` model (plan, amount, paymentMethod, unique transactionId, status, starts/expires).
- Auth: bcryptjs hashing, JWT with plan/subStatus claims, HTTP-only cookies, Zod validation, duplicate-email `409`, invalid-credentials `401`.
- Subscriptions: `POST /subscriptions/request` (PENDING, unique TrxID), `GET /subscriptions/status` (remaining days + history), admin approve/reject with +30-day activation and auto-downgrade of expired plans.
- Frontend: sign-in/sign-up pages and dashboard subscription pricing (Bengali initially), bKash/Nagad checkout modal.
- Verified end-to-end (register → duplicate 409 → login → request → duplicate-Trx 409 → approve → ACTIVE).

## Phase 4 — Legacy web polish & mobile NativeWind (2026-12-11/12)

- Tailwind CSS (CDN, later compiled) + DM Sans on the legacy site; inline SVG icons replacing all mojibake glyphs; light/dark themes with persisted toggle; navbar/font/spacing fixes; responsive passes.
- Mobile app: NativeWind (Tailwind) setup, DM Sans loading, light/dark palettes, SignIn/SignUp/Subscription screens wired to the API with offline demo fallback.
- Full-stack QA scripts created: `scripts/verify-full-stack.mjs`, `scripts/probe-api.mjs`, `scripts/test-auth.mjs`.

## Phase 5 — Next.js migration (`apps/web`) — commit `fd3e6f8` (2026-12-12)

- Replaced all static HTML with a **Next.js 16.5 + React 19 + TypeScript + Tailwind 3.4** App Router application:
  - Routes: `/`, `/features`, `/platforms`, `/how-it-works`, `/pricing`, `/privacy`, `/terms`, `/signin`, `/signup`, `/dashboard`, `/auth/success`, custom 404. Legacy `.html` URLs redirect permanently.
  - Dashboard rebuilt in React: discovery (scan/search/presets/filters/sort/grid-table/CSV), lead dossier drawer, AI pitch studio, add-prospect modal, integrations hub, drag-and-drop pipeline, computed analytics, subscription panel with checkout.
  - Production Tailwind build via PostCSS (no CDN), `next/font` self-hosted fonts, dark/light themes, SEO/OG/JSON-LD.
- `apps/web-legacy` removed; root scripts, `vercel.json`, `.env.example`, and verification tooling repointed to Next.js.

## Phase 6 — Google OAuth (2026-12-12)

- Backend: `GET /auth/providers`, `GET /auth/google` (state-cookie CSRF), `GET /auth/google/callback` (code exchange, profile fetch, find-or-create user, JWT cookie, redirect to `/auth/success`), `src/utils/google.ts` with timeouts.
- Frontend: “Continue with Google” buttons on sign-in/sign-up that check provider availability and show a setup notice when unconfigured.
- Activation requires real `GOOGLE_CLIENT_ID/SECRET` + redirect URI registration (documented in the root README).

## Phase 7 — Performance & motion (2026-12-12/13)

- **Turbopack** dev/build; route-level skeleton `loading.tsx`; in-dashboard skeleton cards; lead grid pagination (24 at a time); lazy-loaded subscription panel.
- Shared single `IntersectionObserver` for scroll reveals; removed costly backdrop-blur from solid cards; view enter/leave transitions with staggered panels; all motion respects `prefers-reduced-motion`.
- Backend: gzip compression, serialized async disk writes for the fallback store, SSR-initialized dashboard data (server-fetched leads, no client waterfall).

## Phase 8 — Brand identity system — commit `20aa7e2` (2026-12-13)

- New signature mark in `apps/web/src/components/brand-icon.tsx`: `LeadPulseIcon` (5 finishes: default/glass/gradient/mono/beacon, sonar rings, ECG pulse wave), `LeadPulseFeatureIcons` duotone suite, `BrandLogo` lockups (navbar/footer/auth/icon).
- Integrated into header, footer, and auth shell; static `favicon.svg` redrawn to match; landing/features tiles use the new feature icons.
- Mobile app icon generated from the mark (512×512 PNG) and wired into Expo `app.json` (icon, adaptive icon, splash).
- Bug found & fixed during integration: storing client components in an array broke Flight serialization (`$undefined`) — solved with a client `FeatureIcon` switch component taking a serializable name.

## Phase 9 — Admin guard & honest verification states — commit `fc63044` (2026-12-13)

- `requireAdmin` middleware: subscription admin endpoints guarded by the `ADMIN_EMAILS` allowlist (403 for non-admins; dev fallback with one-time warning when unset). Verified live on an alt-port instance.
- Pattern-guessed emails are now labeled `UNVERIFIED` (never `VERIFIED`); domain derivation uses saner brand words instead of whole scraped company strings; queue/shutdown failures are logged instead of swallowed.
- In-dashboard **admin approvals UI**: pending requests with Approve/Reject, click-tested live (approval flow verified end-to-end).

## Phase 10 — SSR, DB reconnect, API timeouts — commit `883905f` (2026-12-13)

- Dashboard server-renders initial leads (`ƒ /dashboard`); client skips duplicate fetch when SSR data is live.
- Background DB reconnect loop (5s) clears the circuit breaker automatically when the database recovers.
- Frontend API requests time out gracefully (15s default, 90s for scans) via `AbortController`.
- `isAdmin` exposed on `/auth/me` responses (web + mobile types).

## Phase 11 — Cleanup — commit `3c7ae7b` (2026-12-13)

- Removed dead duplicate `email-verifier.ts` + its orphan test (production uses `emailVerifier.service.ts`).
- Removed ~3.4 MB of unreferenced legacy FontAwesome binaries.
- Capped the in-memory fallback lead store at 500 entries (scan + queue paths).

## Phase 12 — Branded auth pages — commit `061f687` (2026-12-13)

- Sign-in/sign-up cards gained the centered `BrandLogo` auth lockup (theme-aware) and dual Google + Apple OAuth buttons (`GoogleBrandLogo`, `AppleBrandLogo`); Apple shows an honest setup notice until an Apple endpoint exists.
- Real login flow re-verified in-browser with the premium tester after the redesign.

## Phase 13 — Backend hardening + unit tests — commit `5a3932b` (2026-12-13)

- Sliding-window **rate limiting** on auth endpoints (15/min/IP, `429` + `X-RateLimit-*` headers, verified live).
- **Strict CORS**: configured origins + localhost (any port) + `*.vercel.app`; non-browser clients unaffected. Verified live.
- `trust proxy` for correct client IPs behind Render/Vercel.
- New backend unit suite (`apps/backend/tests/auth-utils.test.ts`, `node:test` via tsx): password hashing, JWT claims/tamper rejection, Zod schema behavior, Google OAuth URL building — **10/10 passing** (`npm run test:backend` from the root).

## Phase 15 — Root files & Redis hardening (2026-12-13)

- `docker-compose.yml` completed: append-only persistence, `redis-cli ping` healthcheck, documented local usage (`docker compose up -d redis`).
- Root `.env.example` synced with backend (Google OAuth, `ADMIN_EMAILS`, `FRONTEND_URL`); `render.yaml` gained `REDIS_URL`/`GOOGLE_*`/`ADMIN_EMAILS`/`FRONTEND_URL` slots.
- Redis reconnect strategy: exponential backoff capped at 30s, never terminal, throttled logging (the old give-up-after-5 behavior could strand the queue).
- **Bug found & fixed by live testing:** with Redis enabled but unreachable, scan responses hung indefinitely because BullMQ's offline queue buffered the enqueue. Enqueue is now bounded by a 2s race — verified: dead-Redis scan completes in ~6.4s (was >192s hang), and a real in-memory Redis run processed the scan-notify job to 100% with DB inserts.
- Queue worker log prefixes cleaned to ASCII tags.

## Phase 14 — Documentation sync (2026-12-13)

- Root README: badges, repository/maintainer header, OAuth setup section, performance notes, accurate QA counts, author + license footer.
- Sub-READMEs (web/backend/mobile) synced to final state: routes, env vars, admin guard, SSR/pagination, app icon, English USD pricing.
- This work log added at `docs/WORK_LOG.md` and linked from the root README.

---

## Phase 16 — PostgreSQL (Supabase) migration (2026-12-13)

- ORM upgraded from SQLite to **PostgreSQL via Supabase** (Prisma remains the ORM; `prisma` was already a devDependency):
  - `prisma/schema.prisma` datasource switched to `provider = "postgresql"` with pooled `DATABASE_URL` (`:6543?pgbouncer=true`, transaction mode for the running app) and `DIRECT_URL` (`:5432`, session mode for migrations/`db push`).
  - Credentials live only in the gitignored `apps/backend/.env`; committed examples contain placeholders only.
  - Schema applied with `prisma db push` (already in sync); Prisma Client regenerated.
  - Model shapes unchanged (String status columns backed by TS const-object enums), so no application code churn was needed beyond config/log/health strings (`type: 'PostgreSQL'`).
- Password security verified: bcryptjs hashing at rest (10 salt rounds), JWT + HTTP-only cookies, rate limiting on auth endpoints.
- Installed Supabase agent skills (`npx skills add supabase/agent-skills`) into `.agents/skills/` (`supabase`, `supabase-postgres-best-practices`) for future AI-assisted database work.
- Deploy configs updated: `render.yaml` now expects pooled/direct Postgres URLs via secrets (no more `file:./dev.db`), root/backend `.env.example` document both URLs.
- Verified end-to-end on PostgreSQL: health reports `PostgreSQL` connected; unit tests 10/10; test-auth 15/15; API probe 17/17; verify-full-stack 26/26; premium tester re-provisioned as PRO/ACTIVE in the new database.

## Phase 17 — Supabase API keys configured (2026-12-13)

- Project Supabase URL + publishable/secret keys stored in the gitignored `apps/backend/.env` only (server-side; secret key never exposed to web/mobile clients, never committed).
- Backend config (`src/config/env.ts`) exposes `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`; `/health` reports `services.supabase.configured` without leaking values.
- Live verification against PostgREST: secret key reads rows (service role, RLS bypass) while the publishable key returns zero rows under RLS — the secure default for browser-style access, with Prisma direct connections unaffected.
- A third provided token of unspecified purpose was stored locally as `SUPABASE_SIGNING_SECRET` (unused by current code) rather than guessed at.
- ⚠️ The secret key was shared in chat — **rotate it in the Supabase dashboard** and update `.env` accordingly.

## Phase 18 — Feature completion pass (2026-12-13)

Closed the remaining functional gaps so every advertised surface is wired end-to-end:

- **Password reset (complete flow):** `POST /auth/forgot-password` returns a generic message (no account enumeration), stores only the SHA-256 hash of a random token with a 30-minute expiry (`passwordResetTokenHash`/`passwordResetExpiresAt` columns, applied via `prisma db push` to Supabase PostgreSQL), and logs the reset link in dev (wire an email provider in production to deliver it). `POST /auth/reset-password` verifies hash + expiry, bcrypt-hashes the new password, and clears the token (single-use). Frontend: `/forgot-password` and `/reset-password` pages (AuthShell styling, confirmation + 8-char validation), a "Forgot password?" link on `/signin`, and a success banner after reset (`/signin?reset=1`). Auth rate limiting covers both endpoints.
- **Apple sign-in endpoint:** `GET /auth/apple` now exists and returns a structured `503` ("not configured") instead of a 404; `/auth/providers` reports `{ google, apple: false }` honestly. Real Apple login still needs an Apple Developer account + OAuth configuration.
- **Nova AI chat widget:** floating copilot on the dashboard (`components/nova-chat.tsx`) talks to `POST /chat` with correct history handling (prior turns only; the in-flight message is sent separately, not duplicated), renders the backend's own "GEMINI_API_KEY is not configured" message in-chat when no key is set, and supports auto-saving visitor leads via the existing JSON-block flow.
- **Live scan progress (SSE):** the dashboard opens an `EventSource` to `GET /leads/stream` during scans and renders a real progress bar (pct + stage text, `role=progressbar`); the stream closes cleanly on completion/error. Hardened `apiKeyAuth` to also accept a valid user JWT (cookie/Bearer) so setting `INTERNAL_API_KEY` cannot break browser clients or SSE (which cannot set headers).
- **CRM sync actions:** "Sync to CRM" buttons (bulk-selected and per-lead in the drawer) download a generic-CRM JSON payload (`provider`, `exportedAt`, `leads[]`) — an honest export-based sync until a specific CRM API integration is configured.
- **QA coverage:** `scripts/probe-api.mjs` extended 17 → 21 checks (providers, Apple 503, forgot/reset validation). Live end-to-end reset test with a throwaway account passed 15/15 (register → forgot → token from dev log → bad-token 400 → reset → reuse rejected → old password 401 → new password login → SSE progress events → chat graceful error).

## Phase 19 — Environment rotation: Upstash Redis + provider keys (2026-12-13)

Applied a new operator-provided env block to the gitignored `apps/backend/.env` (JWT and other existing secrets preserved; pre-change backup kept outside the repo):

- **Active & verified:** `REDIS_URL` now points at Upstash (TLS `rediss://`) — PING returns `PONG`, backend logs `Redis connected successfully` + `BullMQ Queue "lead-processing-queue" initialised`, and a live scan job ran through the worker to 100%. `SERPER_API_KEY` verified live (search API 200) and end-to-end: authenticated `POST /leads/scan` returned 5 leads in ~6.3s using the new key. `PROXYCURL_API_KEY` stored (also aligned to its `NUBELA_API_KEY` alias, which config treats interchangeably); `APOLLO_API_KEY` stored and registered in `src/config/env.ts` (not yet consumed by any service — Apollo currently appears only as a source-platform label).
- **Database URLs pasted but NOT activated — tested unreachable:** both pasted Supabase URLs for a new `ap-southeast-2` project failed verification before any config change: the direct `db.<ref>.supabase.co:5432` host does not resolve in DNS, and the pooler (`aws-0-ap-southeast-2`) returns `ENOTFOUND tenant/user postgres.<ref> not found` — the same tenant error on `:5432`/`:6543` with either password and on every other regional pooler probed. The two pasted URLs also carry *different* passwords, so at least one is wrong. Likely causes: mistyped project ref, wrong region, or paused/deleted project. The previously working pooled+direct pair therefore remains active in `.env`; the pasted pair is preserved as inactive comments in `.env` for a one-step swap once corrected strings are supplied (then: `prisma db push` to the new project + re-provision premium tester + re-run suites).
- `SUPABASE_URL`/publishable/secret keys in `.env` still belong to the previous project; supply the new project's keys if the database switch proceeds.
- Committed examples (`apps/backend/.env.example`, root `.env.example`) contain placeholders only; Redis comment now documents the `rediss://` TLS form.
- ⚠️ DB passwords, Redis password, and Serper/Proxycurl/Apollo keys were pasted in chat — **rotate all of them** in their dashboards and update `.env`.

## Phase 20 — Admin dashboard + complete CRM wiring (2026-12-13)

Made Admin and CRM first-class, database-backed surfaces instead of browser-local state:

- **Schema (PostgreSQL via `prisma db push`):** `Lead` gained CRM fields — `phone`, `location`, `industry`, `companySize`, `intentSignal`, `confidence`, `pipelineStage` (default `discovered`), `notes`, `saved` (+indexes); scan persistence now carries scraper enrichment into these columns instead of dropping it. `User` gained `isAdmin` and `disabled` flags.
- **Lead CRM CRUD (`/leads`):** create/update schemas (`src/validations/crm.ts`) cover all CRM fields; manual creates are forced `UNVERIFIED` server-side (only the scan/verification pipeline may mark `VERIFIED`); regular users cannot set `verificationStatus` via PATCH. New `POST /leads/bulk` (delete/stage/save/unsave). Optional user auth scopes signed-in non-admins to their own leads on list/get/update/delete/bulk (404 on cross-user access, scoped fallback store); strict admins = DB `isAdmin` or `ADMIN_EMAILS` allowlist (dev fallback does **not** bypass ownership); anonymous SSR/script/mobile-demo callers keep legacy behaviour.
- **Admin system (`/admin/*`, requireAuth+requireAdmin):** `GET /admin/stats` (users/leads/subscriptions/revenue counters), full user management (paginated search, create with bcrypt password, plan/credits syncing subscription state, admin/disable flags with self-guards, delete with cascade), paginated subscription oversight with requester info. Legacy `/users` router is now admin-guarded too (was fully open). Subscription approve/reject now returns **409** unless the request is `PENDING` (double-processing fixed).
- **Frontend CRM:** pipeline stage, saved flag and notes persist to the database (optimistic UI with revert + toast on server error); Add Prospect POSTs to the API (browser-local fallback with an honest notice when signed out/offline); lead drawer gained a full **Edit** form and two-step **Delete**; bulk toolbar gained save-to-CRM and two-step bulk delete; "Sync to CRM" relabeled honestly to **Export CRM JSON**. Sample/local leads remain browser-only and are labeled as such.
- **Frontend Admin tab:** new `?tab=admin` (hidden for non-admins, deep-link guarded) with stat cards, user table (plan/credits editing, admin/disable/delete with self-guards, pagination + search), create-user form, and subscription approvals with status filters. The duplicated approvals block was removed from the subscription panel.
- **Integrations honesty:** fake Salesforce/HubSpot/Sheets/Apollo/PDL connect toggles removed — the hub now lists only what works (Generic CRM JSON export, server-side Serper) and states the rest are hidden until implemented end-to-end.
- **Verification:** backend unit tests 20/20 (10 new CRM-schema tests), API probe 30/30, live E2E Phase A 22/22 (admin user lifecycle, disable/login, lead lifecycle, subscription 409 guards) and Phase B 14/14 under an `ADMIN_EMAILS`-locked restart (non-admin 403s, cross-user lead 404s, scoped empty list) — backend then restored to normal env. Web lint/typecheck/production build clean; mobile typecheck clean. Browser click-through was not possible this pass (paired browser offline); UI is verified via build, bundle and the HTTP E2E.

## Phase 21 — Main scan engine fixes (2026-12-13)

Audited and repaired the discovery engine (`scraper.service`, scan endpoint, BullMQ worker, email verifier) end-to-end:

- **Security:** removed a hardcoded Serper API-key fallback from source (two call sites in `scraper.service.ts`); the key now comes from `SERPER_API_KEY` env only, and a missing key degrades to the directory supplement with a clear log instead of silently using an embedded credential.
- **Parser honesty (`parseMultiPlatformResult`):** fabricated phone numbers (randomly generated per region) removed — phones are now extracted only when a plausible number appears in the snippet; random `companySize` brackets and default `seniority` removed (undefined without evidence); random 86–99 confidence replaced with a deterministic evidence score (0.60 base + snippet-email/full-parse/role/company signals, capped 0.95); `intentCategory` defaults to `discovered` instead of `tech_expansion`.
- **Verification integrity:** search-parsed leads were labeled `VERIFIED` even when the email was a pattern guess — now `UNVERIFIED` (snippet-found or guessed). Directory supplements are also injected as `UNVERIFIED`. Catch-all domains now report `CATCH_ALL` instead of `VERIFIED` in `emailVerifier` (result type + single-mailbox semantics). The BullMQ worker's verification step was pooled (5 concurrent) and extended: existing unverified addresses get a single-mailbox SMTP check (upgrade/downgrade honestly), permutation discovery only runs when no email exists.
- **Serper efficiency:** dropped the doomed `num=30` first attempt (free tier rejects it, wasting a request per scan); pagination is now target-sized (`num=10` × 1–5 pages in parallel) with per-page failure isolation.
- **Dedupe & persistence:** worker rescans ignored `excludeUrls` and both persist paths used bare `createMany`, accumulating duplicate rows. Added `@@unique([userId, linkedinUrl])` (existing rows deduped first — 0 duplicates found), a shared `persistScannedLeadsToDb` upsert helper used by sync scan **and** worker (full CRM field mapping in both — the worker previously dropped phone/industry/confidence/etc.), single consistent `scanJobId` for enqueue + response, and synchronous scan responses now merge DB rows so fresh leads carry real ids (CRM stage/save/edit/delete work immediately; frontend `isDbLead` also hardened against id-less leads).
- **Platform routing:** `normalizePlatform` no longer treats any string containing the letter "x" as Twitter (e.g. "Phoenix" → LinkedIn default; bare `x`/`x.com` still map to Twitter).
- **Verified live:** engine E2E 12/12 — all six platforms (LinkedIn/Twitter/Upwork/Apollo/Custom/All) returned 5 leads each in 5.7–10.7s with DB ids and non-VERIFIED honest statuses, CRM PATCH on a fresh scan lead succeeded, rescan kept the DB pair-unique (0 duplicate URLs), SSE emitted progress, and the worker completed 6 queued jobs. Backend unit tests 31/31 (11 new engine parser/platform tests). One mid-verification `verify-full-stack` failure (11 web checks at status 0) was traced to the web process dying when its launching shell exited — not a code regression; restarted standalone, suite back to 26/26.

## Phase 22 — README refresh (2026-12-13)

Audited all four READMEs against the current codebase and corrected drift from Phases 18–21 (documentation only, no code changes):

- Root `README.md`: QA counts updated (probe 17 → **30** checks, backend unit 10 → **31**); known-limitations now state saved/stage/notes persist in the database (localStorage is only the sample/offline fallback) and that admin = DB `isAdmin` and/or `ADMIN_EMAILS` with strict-admin CRM bypass semantics; architecture tree/diagrams updated (Admin tab + `/admin` routes, Nova chat in components, provider label corrected to Serper/Proxycurl-Nubela/PDL/Gemini, use-case **U11** for admin user management, lead dossier edit/delete); subscription-flow diagram now uses the Admin tab + `/admin/subscriptions` endpoints; scan-flow persistence reads "deduplicated upsert by profile URL"; ERD gained `User.isAdmin`/`disabled` and all Lead CRM fields (`phone`, `location`, `industry`, `companySize`, `intentSignal`, `confidence`, `pipelineStage`, `notes`, `saved` + unique note); quick-start env notes cover `rediss://` TLS, `ADMIN_EMAILS`, provider aliases, and no-hardcoded-keys; routes list completed (`/forgot-password`, `/reset-password`, `/auth/success`, dashboard tabs incl. admin); API reference gained the lead CRUD row and scoped-list filters.
- `apps/backend/README.md`: project layout lists the admin router/controller and CRM validation schemas.
- `apps/mobile/README.md`: documents server ownership-scoping for signed-in lead lists (demo mode stays sample-based).
- Validated: all 7 Mermaid diagrams intact, code fences balanced in every README, no secret-shaped strings in committed docs, all referenced paths exist.

## Phase 23 — Responsive polish + authentication setup hardening (2026-12-13)

Deep-check pass over every web page/component, mobile screens, and auth configuration:

- **Responsive fixes (web):** dashboard header **Add Prospect** and **Integrations** buttons were `hidden` below sm/md — unreachable on phones; now always visible (header wraps). Toast stack moved from `bottom-5` to `bottom-24` so it no longer covers the Nova FAB. AI Pitch dialog gained `overflow-y-auto` (content clipped on short screens). Landing stat values scale `text-3xl → sm:text-4xl`. Audited and confirmed sound: site header mobile menu (all links + auth actions), pipeline board (1 col → md 2 → xl 4, drawer stage-select for touch since HTML5 drag is mouse-only), lead table (`overflow-x-auto` over `min-w` table), admin tables (scroll wrappers), auth shell (single-column on mobile), Nova panel (`min(92vw,384px)`), containers (`px-5 sm:px-8`, dash `px-4 sm:px-6 lg:px-8`).
- **Mobile app:** landing feature-card `minWidth` 160 → 140 so the 48%-width cards wrap cleanly on 320px-class screens instead of forcing overflow.
- **Authentication setup (proper local hardening):** `ADMIN_EMAILS=premium.tester@leadpulse.ai` is now set in the gitignored backend `.env` (was relying on the dev fallback where any authenticated user is admin). `scripts/create-premium-tester.mjs` now also persists the DB `isAdmin` flag for the tester (idempotent), so the tester is admin via both mechanisms. `scripts/test-auth.mjs` and `scripts/probe-api.mjs` perform admin actions with the premium-tester token (with dev-fallback tolerance), so suites pass under the locked allowlist.
- **Session-hint hardening:** web `saveSessionHint` no longer persists the JWT in `localStorage` (XSS exposure) — it stores only `{email}`; the token lives in the HTTP-only cookie / in-memory response only. (The hint was only ever existence-checked.)
- **Final QA:** locked-admin E2E 7/7 (premium admin 200; throwaway non-admin `isAdmin=false`, stats/users/legacy `/users` → 403, cleanup cascade); live scan sanity with DB-id leads; reset bad-token guard intact; backend unit 31/31, probe 30/30, test-auth 15/15, verify-full-stack 26/26, web lint/typecheck/production build clean, mobile typecheck clean. Browser visual pass still unavailable (paired browser offline) — responsive verification is via code audit + build + HTTP E2E. This commit was rebased onto origin's same-origin Vercel API + perf commits (clean auto-merge; remote batched `createMany` persist, concurrent email verification, and non-prod-only dev fallback all preserve Phase 20/21 invariants, and the email-only session hint keeps cookie auth primary with their Bearer plumbing as an unused fallback) and the full suite was re-run green on the merged code, including a live scan and same-origin `GET :3000/api/v1/health` → 200.

## Phase 24 — Rest-of-codebase sweep: mobile data layer, token storage, stale-claim fixes (2026-12-13)

Checked the remaining files not covered by Phases 20–23 (mobile screens/services, web auth-success/theme/google-button, backend server/config/chat/health, root configs, seed, env examples) and fixed what was actually stale or broken:

- **Mobile data layer (`apps/mobile`):** `ApiLead` now carries the CRM fields the API returns (`phone`, `location`, `industry`, `companySize`, `intentSignal`, `confidence`, `pipelineStage`, `notes`, `saved`). `LeadsScreen.mapApiLead` no longer fabricates scores by index (real `confidence` → score, deterministic hash fallback like web), hardcodes `location: 'N/A'`/`industry: 'B2B'`, or forces `status: 'new'` — it maps real location/industry/stage/notes. Dashboard pipeline snapshot now computes real per-stage counts from fetched leads (sample values only in offline/mock mode) with max-relative bar widths. `LeadDetailScreen` gained Title/Phone rows and only renders Compose Email when the address contains `@`. Settings screen: stack text corrected (`Prisma + SQLite` → `Prisma + PostgreSQL (Supabase)`, also the landing pill), and the API-URL input now actually drives the health check (`fetchHealth(url)` via `normalizeBaseUrl`) with honest help text about `EXPO_PUBLIC_API_URL` persistence.
- **Web token storage:** reconciled the email-only session hint with the same-origin Bearer plumbing — the JWT for cross-origin Bearer fallback now lives in tab-scoped `sessionStorage` (`leadpulse_token`, cleared on logout/tab close), the localStorage hint stays email-only, and a legacy localStorage-token read remains only as a one-time migration fallback that self-cleans on next login. Same-origin cookie auth (incl. the OAuth exchange endpoint, which also sets the cookie) is unaffected. Apple button notice and privacy-page cookie sentences updated to match.
- **Backend:** startup banner no longer claims `CORS Allowed: All origins` — it reports the configured origin count + localhost/`*.vercel.app` rules that are actually enforced.
- **Audited clean (no changes):** site header/mobile menu, theme toggle + pre-hydration init, layout metadata/viewport, 404 page, privacy/terms shells, features/platforms/how-it-works/pricing grids (breakpoint-prefixed throughout), `next.config.mjs` redirects + `serverExternalPackages`, docker-compose Redis service, root `vercel.json`/`render.yaml` (ADMIN_EMAILS already a synced secret), seed script (valid UTF-8; typechecks standalone), env-example key parity between root and backend, password rules consistent (8 chars) across signup/reset/backend, no TODO/FIXME markers in app source, remote serverless guards in redis/localStore/chat verified sound.

## Phase 25 — REA black-box API audit (2026-12-13)

Used REA (reverse-engineering toolkit) to independently inventory the shipped API surface and reconcile it against documentation and live behavior:

- **Backend artifact analysis** (`rea-agents analyze-javascript-application` CLI over the built `apps/backend/dist`, Evidence `ev_e2962b8c…`): 42 files parsed, 0 failures, complete coverage, 34 endpoint nodes. Fragments confirm the full surface — auth (`register/login/logout/me/providers/google/google/callback/google/exchange/forgot-password/reset-password/apple`), leads (`/, /scan, /stream, /bulk, /:id`), users, admin (`/stats`, users, subscriptions + `/:id`), subscriptions (`request/status/admin/list/admin/:id`), chat, health, API root `/` — plus external calls to Serper search and Nubela work-email. No undocumented backend routes; no unexpected external endpoints.
- **Web bundle analysis** (Evidence `ev_6359aaa7…` over the 7 API-bearing built chunks; full-tree analysis aborted in the analyzer (V8 exit 134), so the subset with complete coverage is the evidence boundary): 15 fetch/EventSource endpoint call sites and storage mechanisms observed — `sessionStorage` get/set/remove present (Phase 24 token storage), localStorage keys exactly `leadpulse_notes/saved_ids/stages`, `lp_theme`, and the auth hint. Exact URL strings are dynamic template concatenations (`${base}/auth/…`) that static analysis does not resolve into endpoint values (analyzer-stated limitation); paths are corroborated by source and the live probe suite.
- **Runtime capture** (REA-controlled headless Chrome, 390×844 mobile viewport, Evidence `ev_3f68d2d2…`, confidence *observed*): sign-in page loads and executes at mobile size; network bodies are not retained by default in this capture mode, so runtime URL evidence is bounded to the completed scenario.
- **Fixes from the audit (documentation/probe coverage):** `POST /auth/google/exchange` and `GET /` (API info) were implemented (remote same-origin work) but missing from both README API tables — now documented in root + backend READMEs. Exchange behavior verified live: invalid code → 401 "session expired", missing code → 400, single-use with 2-minute TTL in code. Probe extended with exchange-invalid (401) and API-root (200) checks (**30 → 32**).

## Phase 26 — Full rebrand: LeadPulse AI → ClientHunter AI (2026-12-13)

Renamed the product display brand across the full codebase, following the supplied brand system (wordmark **Client** + orange **Hunter** + AI badge; auth tagline "Hunt Verified B2B Buyers on the Pulse"):

- **Web:** wordmarks in `brand.tsx` (BrandMark) and all three `BrandLogo` variants (navbar/auth/footer) in `brand-icon.tsx`; every `LeadPulse AI` display string → `ClientHunter AI` across layout metadata (title/template/OG/Twitter/siteName), landing (hero, JSON-LD, platform copy), sign-in/sign-up/forgot/reset/pricing/platforms/how-it-works/privacy/terms/dashboard metadata, site header/footer, auth shell, dashboard (sr-only title, home aria-label, SMS pitch identity), and the sign-up prompt ("New to ClientHunter?").
- **Mobile:** `app.json` display name → `ClientHunter AI` (slug kept), landing wordmark + sentence, auth-shell wordmark, dashboard `CLIENTHUNTER AI` kicker.
- **Backend:** API root name → `ClientHunter AI API` (probe expectation updated), startup banner, type-definitions comment, seed log line, and synthesized scan-user email domain `@leadpulse.ai` → `@clienthunter.ai` (sync scan + worker).
- **Docs/config:** root + backend/web/mobile READMEs (titles, intros, diagram label), root `package.json` description (also fixes its stale SQLite wording), `.env.example` header, QA script headers.
- **Intentionally unchanged (compatibility, matching the supplied brand code):** `LeadPulseIcon`/`LeadPulseFeatureIcons` component identifiers, npm workspace package names (`@leadpulse/*`), storage keys (`leadpulse_auth`, `leadpulse_token`, `leadpulse_*`, `lp_theme`), the premium tester account email (`premium.tester@leadpulse.ai` — a DB identity, not display copy), Expo slug, Render service name `leadpulse-api`, Docker container name, deployed domains (`lead.codernest.cloud`), and historical WORK_LOG entries (this phase is the rename record).
- **Verified live:** landing HTML title is `ClientHunter AI — AI-Powered B2B Lead Generation Platform` with zero `LeadPulse AI` display strings; backend root returns `ClientHunter AI API`; backend/web/mobile typechecks + web lint/build clean; probe 32/32, test-auth 15/15, verify-full-stack 26/26.

## Phase 27 — SEO overhaul + Nova brand icon/button (2026-12-13)

- **SEO metadata:** layout keywords expanded from 5 generic terms to 14 search-intent terms (incl. long-tail and Bangladesh/bKash angles) plus `authors/creator/publisher/applicationName/category` and OG locale; landing page gained its own keyword set; features/platforms/how-it-works/pricing keyword lists expanded with long-tail search phrases. Platforms meta description corrected to describe actual data sources (no Salesforce/HubSpot connect claims, consistent with the hidden-integrations honesty of Phase 20). No ranking position can be guaranteed — ranking depends on authority, content, competition and time; this pass implements every on-page/technical factor under the codebase's control.
- **Structured data:** landing JSON-LD is now an `@graph` (Organization + WebSite + SoftwareApplication with Free/PRO offers and a real feature list; no fabricated ratings). Pricing gained `FAQPage` schema generated from the same `FAQS` array the page renders (Q&A text mirrors visible content exactly).
- **New SEO infrastructure files:** `app/sitemap.ts` (7 public routes with priorities), `app/robots.ts` (allow public, disallow dashboard/auth/api, sitemap reference), `app/opengraph-image.tsx` + `app/twitter-image.tsx` (branded 1200×630 navy card with Client**Hunter** wordmark, AI badge, radar rings, pulse wave), `app/manifest.ts` (ClientHunter AI standalone PWA manifest).
- **Nova branding:** the `NovaCopilot` feature icon is redrawn as the actual ClientHunter brand mark at icon scale (navy squircle, orange ring, ECG pulse into the target node) — every usage (landing/features cards, chat panel header) updates automatically. The floating chat button drops the violet gradient + generic message glyph for a brand-styled card button (app-card background, orange border, brand icon); user chat bubbles use the official indigo→violet→orange brand gradient.
- **Verified live (10/10):** `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest`, `/opengraph-image`, `/twitter-image` all serve correctly; home HTML carries expanded keywords + `og:image`; landing/pricing JSON-LD parses with the expected types; production build lists all new routes. Standard suites re-run green (probe 32/32, verify-full-stack 26/26).

## Phase 28 — True-device responsive audit + dashboard layout polish (2026-12-13)

Visual QA at real device widths using CDP device emulation (375×844 phone, 768×1024 tablet, 1440×900 desktop) across landing, sign-in, pricing, and dashboard (discovery/pipeline/analytics/subscription tabs). Note: plain `--window-size` headless screenshots below 500px are misleading (Chrome clamps layout width and crops); CDP `Emulation.setDeviceMetricsOverride` gives true layouts — at true 375px the landing/sign-in/pricing pages were already correct, which the cropped captures had disguised.

- **Dashboard header (phone):** compact button sizing (`px-3 py-2 text-[12px]` → sm up), actions container `min-w-0` overflow guard, user-email chip narrower on mobile, tabs smaller on mobile (`px-3 py-2 text-[13px]` → sm up). The wrapped 3-row mobile header now fits cleanly with every action reachable.
- **Active-tab visibility:** the scrollable tab bar now auto-scrolls the active tab into view (`scrollIntoView` inline-center on tab change) — deep-linking to `?tab=subscription` on mobile previously left the active pill clipped at the edge; verified fixed in re-shot.
- **Desktop header:** live-stats pill now `2xl:` only, so 1280–1535px viewports (incl. 1440 MacBook-class) get a single-row header instead of wrapping actions to a second row.
- **Tablet (768px):** scan form goes side-by-side from `md:` (220px platform / fluid keywords / auto button) instead of stacking; filter groups render in a 2-column grid (`sm:grid-cols-2`, restoring the single-column sidebar stack at `xl:`).
- **Copy honesty:** results count no longer claims all leads are "verified" (`Showing N B2B leads`); pipeline subtitle updated from browser-storage wording to CRM persistence (Phase 20).
- **Verified by re-screenshot:** phone dashboard header/tabs/scan panel, tablet scan form + 2-column filters, analytics stat stacking, subscription active-tab visibility. Suites re-run green: web lint/typecheck/build, backend unit 31/31, probe 32/32, test-auth 15/15, verify-full-stack 26/26.

## Phase 29 — Final whole-codebase check (2026-12-14)

Complete final verification of every file and the GitHub state:

- **GitHub condition:** repo `mdmukithasan429-ux/client_hunter`, branch `main` in sync with `origin/main` (0 ahead / 0 behind at check time), clean working tree. 250 tracked files (web 60, backend 53, mobile 33, vendored `.agents` skills 40, QA screenshots, configs/docs). No real `.env` tracked (backend `.env` is gitignored); secret scan of the tracked tree is clean — only `[YOUR-PASSWORD]` placeholders and the localhost dev fallback URL in source defaults. The previously hardcoded Serper key is gone from the tree (it remains in pre-Phase-21 git history — rotate it, as with all credentials pasted in chat during earlier phases). Hygiene: generated `apps/web/tsconfig.tsbuildinfo` untracked and `*.tsbuildinfo` added to `.gitignore`.
- **Codebase QA (current HEAD, servers restarted on the final build):** backend `tsc` clean + unit **31/31**; web lint + typecheck + production build clean (incl. `/api/v1` same-origin route); mobile typecheck clean; probe **32/32**; test-auth **15/15**; verify-full-stack **26/26**; premium tester PRO/ACTIVE + admin; live scan sanity (5 DB-id leads, honest statuses); SEO endpoints (`/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest`, `/opengraph-image`) 200; direct API health and same-origin `/api/v1/health` both report PostgreSQL connected (same-origin health cosmetically reports `supabase.configured:false` because the bundled env loader doesn't resolve the backend `.env` paths — DB connectivity itself works).
- **Known remaining items (unchanged, by design):** Google OAuth activation needs `GOOGLE_CLIENT_ID/SECRET` + redirect URI; Apple sign-in is a structured-503 stub; password-reset links are dev-logged until an email provider is wired; set `ADMIN_EMAILS` in production (locally locked to the premium tester); the Phase 19 Supabase project switch still awaits corrected connection strings from the dashboard (current working database retained).

## Phase 30 — True-device responsive fixes: grid blowout, drawer/modal fit, admin tab scroll (2026-12-13)

Authenticated CDP device-emulation audit (375px phone / 768px tablet / 1440px desktop, premium-tester session injected) found and fixed:

- **Lead-grid track blowout (real defect):** implicit grid columns sized by item min-content pushed lead cards to 485px wide on a 375px viewport (measured `firstArticle` rect 485px, `docScrollWidth` 502). Fixed with explicit `grid-cols-1` (`minmax(0,1fr)`) tracks + `min-w-0` items on the lead grid, its skeleton, the pipeline board, and analytics grids. Re-measured: card 343px, `docScrollWidth` 375, drawer exactly 375×844 — all verified visually (drawer contact rows, chips wrap, footer actions stack cleanly).
- **Admin tab visibility:** the auto-scroll effect ran before the Admin button rendered (button only appears once the async user load completes), leaving the active pill off-screen on mobile deep links. Effect now also depends on `user?.isAdmin`; verified pill visible with scroller offset applied, and the panel renders real stats at phone width.
- **Header/tablet polish (from Phase 28 screenshots, verified again post-fix):** compact mobile header buttons + narrower user chip, smaller mobile tab padding, live-stats pill `2xl:`-only, scan form side-by-side from `md:`, filter groups 2-column on tablet.
- **Backend log hygiene:** Redis/BullMQ worker error handlers now throttle repeated connection-error logging (first 3, then every 25th) — intermittent local DNS failures for the Upstash host were flooding the log while retries (exponential backoff capped 30s, bounded scan enqueue) already handled them correctly; DNS currently resolves and Redis connects normally.
- **Final tests:** web lint/typecheck/build clean; backend `tsc` clean; unit 31/31, probe 32/32, test-auth 15/15, verify-full-stack 26/26 re-run green on the final build; both servers restarted healthy (direct + same-origin API).

## Phase 31 — Dashboard mobile UX completion (2026-12-13)

Authenticated CDP device-emulation pass over every dashboard surface at 375px (discovery, results, table view, bulk bar, drawer, add-prospect modal, AI pitch modal, integrations modal, analytics, subscription + checkout, admin) plus backend log inspection:

- **Collapsible filters (mobile/tablet):** the Filter Engine panel (~700px tall) previously pushed all leads below the fold on phones. Below `xl` it is now collapsed by default behind a full-width **Show filters (N active)** toggle (active-count badge included); the sidebar remains always-visible at `xl`. Verified by re-screenshot: leads are immediately reachable on mobile, filters expand/collapse on tap.
- **Table usability:** "Scroll sideways to see all columns →" hints (mobile/tablet only) under both the lead table and the admin users table, placed outside the scroll containers so they stay visible; lead-table avatar no longer stretches (`shrink-0 self-center`, name cell `min-w-0` + truncate).
- **Drawer footer:** Edit/Delete now pair side-by-side at phone width instead of stacked full-width rows, saving vertical space in the 375px drawer (verified visually; all contact rows, chips, and actions fit with zero clipping).
- **Backend log hygiene:** Redis connection-error and BullMQ worker-error handlers throttle repeated identical failures (first 3, then every 25th). Intermittent local DNS failures for the Upstash host had been flooding logs; retry/backoff and bounded scan enqueue already handled them correctly (DNS currently resolves; Redis reconnects normally).
- **Verified:** bulk bar and add-modal measured exactly 343px wide at 375px; pitch/integrations/checkout/admin modals and panels fit at phone width; suites re-run green on the final build (web lint/typecheck/build, probe 32/32, test-auth 15/15, verify-full-stack 26/26; backend unit 31/31 earlier this pass).

## Phase 32 — Whole-website responsive audit (all remaining pages) (2026-12-13)

Extended the Phase 28/31 true-device audit (CDP `Emulation.setDeviceMetricsOverride`, 375×844 phone + 768×1024 tablet) to every remaining page: landing (top/mid/bottom incl. telemetry graph, stats, CTA, footer), features, platforms, how-it-works, pricing, privacy, terms, sign-up, forgot-password, reset-password, custom 404, plus light-theme landing/dashboard at phone width.

- **Result: no code defects found on the static/auth pages.** Every page measures `scrollWidth == innerWidth` (zero horizontal overflow); heroes wrap cleanly, feature/platform/step cards stack correctly, pricing cards and legal text fit, auth cards fit with all actions visible, the 404 and footer layout are clean, and the light theme renders with full contrast (incl. the Nova brand FAB on light card surfaces). The earlier “clipped at 375px” appearance in plain `--window-size` screenshots was confirmed as a headless-Chrome minimum-window-width artifact (layout clamped ~500px, screenshot cropped) — true device-metric layouts were correct throughout; the only genuine layout defects in the whole audit were the Phase 30 dashboard grid blowout and the Phase 31 filter-panel height, both already fixed and re-verified.
- No code changes were required this pass; the deliverable is the verified evidence (15 CDP captures inspected) recorded here. Suites remain green on the current build (Phase 31: probe 32/32, verify-full-stack 26/26, web lint/typecheck/build).

## Verification baseline (current)

| Check | Result |
| ----- | ------ |
| Web lint + typecheck (Next ESLint) | ✅ clean |
| Backend `tsc` + unit tests (`node:test`) | ✅ 31/31 |
| Mobile `tsc` | ✅ clean |
| Production build (Next.js, 13 app routes + custom 404) | ✅ |
| `scripts/verify-full-stack.mjs` | ✅ 26/26 |
| `scripts/probe-api.mjs` | ✅ 32/32 |
| `scripts/test-auth.mjs` | ✅ 15/15 |
| `scripts/create-premium-tester.mjs` | ✅ PRO/ACTIVE |
| Live scan via new SERPER key + Upstash Redis/BullMQ (Phase 19) | ✅ 5 leads, ~6.3s, job 100% |
| Admin + CRM live E2E (Phase 20, incl. ADMIN_EMAILS-locked ownership phase) | ✅ 22/22 + 14/14 |
| Main engine E2E (Phase 21: 6 platforms, dedupe, worker, SSE) | ✅ 12/12 |
| REA API surface audit (Phase 25: backend dist + web chunks + runtime capture) | ✅ complete coverage, 0 undocumented routes after doc fixes |
| SEO endpoints live check (Phase 27: sitemap/robots/manifest/OG/JSON-LD) | ✅ 10/10 |

## Known remaining items

- **Google OAuth activation:** set `GOOGLE_CLIENT_ID/SECRET` (+ redirect URI) in `apps/backend/.env` — code is complete and guarded.
- **Apple sign-in:** UI button + `GET /auth/apple` endpoint exist (structured 503, `apple: false` in providers); activation needs an Apple Developer account and OAuth configuration.
- **Reset emails:** password-reset links are logged by the API in dev; wire an email provider in production to deliver them (flow + token storage are complete).
- **New Supabase project switch (blocked on corrected URLs):** pasted `ap-southeast-2` connection strings tested unreachable (tenant not found / direct host unresolvable, mismatched passwords). Re-copy both URLs from the dashboard Connection panel (confirm project ref + region, project not paused, same password on both), then swap into `.env`, `prisma db push`, and re-provision the premium tester. See Phase 19.
- **`ADMIN_EMAILS`:** set in production so only admins can approve subscriptions (dev fallback allows any authenticated user).
- **Provider keys:** live enrichment quality depends on `SERPER_API_KEY`, `TAVILY_API_KEY`, `NUBELA_API_KEY`, `PDL_API_KEY`, `GEMINI_API_KEY` in `apps/backend/.env`.
- **Git history note:** phases before `fd3e6f8` (2026-12-11 → 2026-12-12) were developed locally and landed in that single migration commit; this log reconstructs them from the session record.

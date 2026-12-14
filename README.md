# ClientHunter AI — B2B Lead Intelligence Platform

![Next.js](https://img.shields.io/badge/Next.js-16.5-black?logo=nextdotjs) ![React](https://img.shields.io/badge/React-19.1-61DAFB?logo=react) ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?logo=tailwindcss) ![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript) ![Prisma](https://img.shields.io/badge/Prisma_PostgreSQL-5.22-2D3748?logo=prisma) ![Node.js](https://img.shields.io/badge/Node.js-22%2B-339933?logo=nodedotjs)

ClientHunter AI discovers, enriches, verifies, and helps you reach out to B2B prospects in real time. It is a **monorepo** with a Next.js web app, a React Native mobile app, and an Express/TypeScript API sharing one data layer.

> **Repository:** [github.com/mdmukithasan429-ux/client_hunter](https://github.com/mdmukithasan429-ux/client_hunter) · **Maintainer:** [@rhasan2026g-cell](https://github.com/rhasan2026g-cell) (`rhasan2026g@gmail.com`)

| Surface            | Path              | Stack                                                      |
| ------------------ | ----------------- | ---------------------------------------------------------- |
| Web app            | `apps/web`        | **Next.js 16 (App Router)** + React 19 + Tailwind CSS 3.4  |
| Mobile app         | `apps/mobile`     | React Native (Expo 54) + TypeScript + NativeWind           |
| API backend        | `apps/backend`    | Express + TypeScript + Prisma ORM + PostgreSQL                 |

> The web frontend was migrated from a static HTML/CSS/JS prototype to Next.js. All routes are now React components (`/`, `/signin`, `/signup`, `/forgot-password`, `/reset-password`, `/dashboard`), Tailwind is compiled at build time (no CDN), and legacy `.html` URLs redirect permanently.

---

## Architecture

```
apps/
├── web/               Next.js 16 + Tailwind CSS (port 3000)
│   ├── src/app/
│   │   ├── page.tsx            Landing (hero, preview, features, steps, platforms, CTA)
│   │   ├── signin/ signup/     Auth forms (loading, inline errors, Google OAuth, cookie session)
│   │   ├── features/ platforms/ how-it-works/ pricing/ privacy/ terms/  Detail + legal pages
│   │   ├── dashboard/          SSR leads · Discovery · Pipeline · Analytics · Subscription · Admin (admins only)
│   │   ├── layout.tsx          Fonts (next/font), metadata, theme init
│   │   └── globals.css         Tailwind + design tokens (dark/light)
│   ├── src/components/         Header/footer, theme toggle, reveal, auth shell, subscription, admin panel, Nova chat
│   ├── src/lib/                Typed API client, lead utils, sample fallback data
│   ├── tailwind.config.ts      Brand palette (#F47B35 / #10243B / #FFF5E9), motion keyframes
│   └── public/favicon.svg
│
├── mobile/            React Native (Expo) + TypeScript + NativeWind
│   ├── App.tsx        DM Sans loading, ThemeProvider, navigation
│   ├── src/screens/   Landing, Dashboard, Leads, LeadDetail, SignIn, SignUp, Subscription, Settings
│   ├── src/services/  api.ts (auth/leads/subscriptions), storage.ts (AsyncStorage)
│   └── src/theme/     Dark/light palettes + ThemeContext
│
└── backend/           Express + TypeScript API (port 5001)
    ├── prisma/        User, Lead, Subscription (PostgreSQL/Supabase; TS const-object enums)
    ├── src/routes/    health, users, leads, chat, auth, subscriptions, admin
    ├── src/controllers/ lead scan/stream/bulk, user, admin, chat (Gemini), auth, subscription
    ├── src/middleware/ auth guards (auto-downgrade), error handler, logging
    ├── src/services/  Scraper/enrichment, email verification
    ├── src/queues/    BullMQ (optional; needs Redis)
    └── data/leads.json  Disk fallback store when DB is unreachable

scripts/               QA tooling (verify-full-stack, probe-api, test-auth, create-premium-tester)
qa-screenshots/        Visual QA captures (desktop/mobile/light/dark)
```

**Request flow:** Next.js web / mobile app → `http://localhost:5001/api/v1/*` (HTTP-only auth cookie + Bearer) → Express controllers → Prisma (PostgreSQL) with in-memory/disk fallback → optional BullMQ queue when Redis is configured.

---

## System diagrams

> All diagrams below are [Mermaid](https://mermaid.js.org) and render natively on GitHub.

### Architecture

```mermaid
flowchart LR
  subgraph Clients["Clients"]
    WEB["Next.js Web App<br/>apps/web :3000"]
    MOB["React Native App<br/>apps/mobile (Expo)"]
  end
  subgraph API["Express + TypeScript API :5001"]
    AUTH["Auth<br/>JWT cookie + Google OAuth"]
    LEADS["Leads<br/>scan, stream, CRUD"]
    SUBS["Subscriptions<br/>request, status, admin"]
    CHAT["Nova Chat<br/>Gemini, 20s timeout"]
  end
  DB[("Prisma + PostgreSQL<br/>Supabase")]
  FALL["Fallback store<br/>in-memory + data/leads.json"]
  REDIS[("Redis + BullMQ<br/>optional")]
  PROV["External providers<br/>Serper, Proxycurl/Nubela, PDL, Gemini"]
  GGL["Google OAuth<br/>accounts.google.com"]

  WEB -->|"/api/v1 + credentials"| AUTH
  WEB --> LEADS
  WEB --> SUBS
  MOB -->|"/api/v1 + Bearer"| AUTH
  MOB --> LEADS
  MOB --> SUBS
  AUTH --> DB
  LEADS --> DB
  LEADS -.->|fallback| FALL
  SUBS --> DB
  CHAT --> DB
  LEADS --> PROV
  AUTH -.-> GGL
  LEADS -.-> REDIS
```

### Use cases

```mermaid
flowchart LR
  VISIT(("Visitor"))
  USER(("Registered User"))
  PRO(("PRO Subscriber"))
  ADMIN(("Admin"))
  SYS(("External Providers"))

  subgraph UC["ClientHunter AI Platform"]
    direction TB
    U1["Browse landing, features, pricing"]
    U2["Sign up / Sign in (email or Google)"]
    U3["Run targeted lead scans"]
    U4["Search, filter and sort leads"]
    U5["View, edit and delete lead dossier, AI pitch"]
    U6["Manage pipeline stages"]
    U7["Export leads to CSV"]
    U8["Submit bKash/Nagad payment (TrxID)"]
    U9["View plan status and history"]
    U10["Approve or reject payments"]
    U11["Manage users, plans and platform stats"]
  end

  VISIT --> U1
  VISIT --> U2
  USER --> U2
  USER --> U3
  USER --> U4
  USER --> U5
  USER --> U6
  USER --> U7
  USER --> U9
  PRO --> U3
  PRO --> U8
  ADMIN --> U10
  ADMIN --> U11
  SYS --> U3
```

### Lead scan flow

```mermaid
sequenceDiagram
  actor User
  participant Web as Next.js Web / Mobile
  participant API as Express API
  participant DB as Prisma PostgreSQL
  participant Prov as Serper / Nubela / PDL

  User->>Web: Choose platform + keywords, Run Scan
  Web->>API: POST /leads/scan (credentials)
  API->>Prov: Discovery + enrichment
  Prov-->>API: Profiles + intent signals
  API->>API: Verify emails, score intent
  API->>DB: Persist leads (deduplicated upsert by profile URL)
  alt DB unavailable
    API->>API: Fallback in-memory + disk store
  end
  API-->>Web: 200 Enriched leads
  Web-->>User: Grid updates with new leads
```

### Subscription approval flow

```mermaid
sequenceDiagram
  actor User
  actor Admin
  participant Web as Dashboard
  participant API as Express API
  participant DB as Prisma PostgreSQL

  User->>Web: Choose PRO, enter TrxID
  Web->>API: POST /subscriptions/request
  API->>DB: Create PENDING subscription
  API-->>Web: 201 Pending
  Admin->>Web: Open Admin tab
  Web->>API: GET /admin/subscriptions?status=PENDING
  API-->>Web: Pending requests
  Admin->>Web: Approve
  Web->>API: PATCH /admin/subscriptions/:id
  API->>DB: Transaction: subscription ACTIVE + user PRO (+30 days)
  API-->>Web: 200 Activated
  Web-->>Admin: Pending list refreshes
```

### Authentication flow

```mermaid
flowchart TD
  START(["Sign in / Sign up"]) --> CHOICE{"Method?"}
  CHOICE -->|Email + password| EMAIL["POST /auth/login or /auth/register"]
  CHOICE -->|Google| GOOGLE["GET /auth/google (state cookie)"]
  GOOGLE --> CONSENT["Google consent screen"]
  CONSENT --> CALLBACK["GET /auth/google/callback"]
  CALLBACK --> PROVISION{"User exists?"}
  PROVISION -->|No| CREATE["Create user: password=null<br/>plan=FREE, subStatus=EXPIRED"]
  PROVISION -->|Yes| ISSUE["Issue JWT"]
  CREATE --> ISSUE
  EMAIL --> ISSUE
  ISSUE --> COOKIE["Set HTTP-only token cookie<br/>+ leadpulse_auth hint (client)"]
  COOKIE --> DASH["Redirect to /dashboard"]
  DASH --> GUARDS["requireAuth on protected APIs<br/>requireActiveSubscription for PRO features"]
```

### Data model

```mermaid
erDiagram
  USER ||--o{ LEAD : "owns"
  USER ||--o{ SUBSCRIPTION : "submits"

  USER {
    string id PK
    string email UK
    string password "bcrypt hash, nullable for OAuth"
    string name
    int credits
    boolean isAdmin "DB admin flag"
    boolean disabled
    string plan "FREE | PRO | ENTERPRISE"
    string subStatus "ACTIVE | EXPIRED | PENDING"
    datetime subExpiresAt
    datetime createdAt
    datetime updatedAt
  }

  LEAD {
    string id PK
    string userId FK "unique with linkedinUrl"
    string name
    string jobTitle
    string company
    string email
    string phone
    string location
    string industry
    string companySize
    string intentSignal
    float confidence
    string pipelineStage "discovered | qualified | contacted | won"
    string notes
    boolean saved
    string verificationStatus
    string sourcePlatform
    string linkedinUrl
    string domain
    datetime createdAt
    datetime updatedAt
  }

  SUBSCRIPTION {
    string id PK
    string userId FK
    string plan
    float amount
    string paymentMethod
    string transactionId UK
    string status "PENDING | ACTIVE | REJECTED | EXPIRED"
    datetime startsAt
    datetime expiresAt
    datetime createdAt
    datetime updatedAt
  }
```

### Deployment

```mermaid
flowchart TB
  subgraph Vercel["Vercel - Web"]
    WEB["apps/web<br/>Next.js production build"]
  end
  subgraph Render["Render - API"]
    API["apps/backend<br/>Express dist server"]
    DBF["PostgreSQL (Supabase)<br/>users · leads · subscriptions"]
  end
  subgraph Devices["End users"]
    BROWSER["Browser"]
    PHONE["Expo Go / mobile build"]
  end
  REDIS[("Redis (optional)")]

  BROWSER --> WEB
  PHONE --> API
  WEB -->|"NEXT_PUBLIC_API_URL + credentials"| API
  API --> DBF
  API -.->|"REDIS_URL set"| REDIS
```

---

## Design system

- **Palette:** Warm Orange `#F47B35`, Midnight Navy `#10243B`, Cream `#FFF5E9`, Indigo `#6366F1` → Violet `#8B5CF6`.
- **Typography:** DM Sans headings + Inter body — self-hosted via `next/font` on web, `@expo-google-fonts` on mobile.
- **Themes:** dark (default) / light via `data-theme` (web, persisted, applied pre-hydration) and `ThemeContext` (mobile). Light palettes use navy-on-cream with deepened muted text.
- **Tailwind:** production build via PostCSS on web (`npm run build:web`); NativeWind v4 on mobile. No CDN scripts anywhere.
- **Motion:** view enter/leave + staggered panels in the dashboard, scroll reveals on landing (shared observer), card entrances on auth pages — all gated by `prefers-reduced-motion`.
- **Performance:** Turbopack dev/build, SSR-initialized dashboard data (server-fetched leads, no client waterfall), route skeleton `loading.tsx` files, paginated lead rendering (24 at a time), lazy-loaded subscription/admin panels, gzip-compressed API responses, serialized async disk writes in the fallback store, DB reconnect loop at boot.
- **SEO (web):** keyword-rich metadata per page (titles/descriptions/canonicals), Organization + WebSite + SoftwareApplication JSON-LD on the landing page, FAQPage schema on `/pricing` (mirrors visible FAQs), generated `sitemap.xml` (public routes only), `robots.txt` (private app/auth/api paths disallowed), branded 1200×630 OG/Twitter images, web manifest, semantic landmarks, skip link, focus-visible rings, ARIA tabs/dialogs. (App/auth routes are `noindex`.)

---

## Prerequisites

- Node.js 22+ (26 LTS recommended)
- npm 9+

## Quick start

### 1) Backend (API + Prisma + PostgreSQL)

```bash
cd apps/backend
npm install
copy .env.example .env        # Windows; cp on macOS/Linux
npm run prisma:generate
npm run prisma:push
npm run dev                   # http://localhost:5001/api/v1
```

Key env: `DATABASE_URL` (Supabase pooled `:6543?pgbouncer=true`) + `DIRECT_URL` (direct `:5432` for migrations), `JWT_SECRET`, `JWT_EXPIRES_IN=7d`, Supabase server keys (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` — secret stays server-side only), optional `REDIS_URL` (`rediss://` TLS for Upstash; empty = queue disabled), optional `ADMIN_EMAILS` (admin allowlist), optional provider keys (`SERPER_API_KEY`, `TAVILY_API_KEY`, `NUBELA_API_KEY`/`PROXYCURL_API_KEY`, `PDL_API_KEY`, `GEMINI_API_KEY`, `APOLLO_API_KEY`, …). No provider keys are hardcoded in source. See `apps/backend/README.md`.

### 2) Web (Next.js, :3000)

```bash
npm install                   # once, from repo root (workspaces)
npm run dev:web               # http://localhost:3000
```

Routes: `/` landing · `/features` · `/platforms` · `/how-it-works` · `/pricing` · `/privacy` · `/terms` · `/dashboard` (tabs via `?tab=discovery|pipeline|analytics|subscription|admin` — admin tab admins only) · `/signin` · `/signup` · `/forgot-password` · `/reset-password` · `/auth/success`. Set `NEXT_PUBLIC_API_URL` if the API isn't on localhost:5001. See `apps/web/README.md`.

### 3) Mobile (Expo)

```bash
cd apps/mobile
npm install
npm run start                 # w = web, a = Android, or scan QR with Expo Go
```

See `apps/mobile/README.md`.

---

## API reference

Base: `/api/v1`. Errors: `{ success:false, status, message, errors?|details? }` (validation 400, malformed JSON 400, conflict 409, auth 401/403).

| Method | Endpoint | Description |
| ------ | -------- | ----------- |
| GET | `/` | API service info (name/version/status) — served at the server origin root, outside the `/api/v1` prefix |
| GET | `/health` | Liveness + DB status |
| GET | `/leads?limit=&page=&q=&pipelineStage=&saved=` | List leads (DB or fallback store; ownership-scoped for signed-in users) |
| CRUD | `/leads`, `/leads/:id` | CRM lead CRUD (create forced UNVERIFIED; stage/saved/notes/edit/delete) |
| POST | `/leads/scan` | Targeted multi-platform scan + enrichment (deduplicated persist, real DB ids in response; background worker verifies emails) |
| GET | `/leads/stream` | SSE scan-progress stream |
| CRUD | `/users` | User management (admin-only; requireAuth + requireAdmin) |
| GET/PATCH/POST/DELETE | `/admin/stats`, `/admin/users`, `/admin/subscriptions` | Admin dashboard: platform counters, user CRUD (plan/credits/admin/disable), subscription oversight (admin-only) |
| POST | `/leads/bulk` | Bulk CRM ops: delete / stage / save / unsave (ownership-scoped) |
| POST | `/chat` | Nova AI assistant (Gemini, 20s timeout) |
| POST | `/auth/register` | Sign up → FREE/EXPIRED + JWT cookie |
| POST | `/auth/login` | Sign in → JWT cookie (plan/subStatus claims) |
| POST | `/auth/forgot-password` | Request reset link (generic response; SHA-256-hashed token, 30-min expiry) |
| POST | `/auth/reset-password` | Set new password with single-use token |
| GET | `/auth/apple` | Apple sign-in stub → structured 503 until Apple Developer OAuth is configured |
| POST | `/auth/logout` | Clear session |
| GET | `/auth/providers` |Enabled auth providers (`{ google: boolean, apple: boolean }`) |
| GET | `/auth/google` + `/callback` | Google OAuth (needs `GOOGLE_CLIENT_ID/SECRET`; local users are provisioned on first sign-in) |
| POST | `/auth/google/exchange` | Exchange the single-use OAuth code from `/auth/success` for a session (sets cookie + returns token; code expires and is consumed once) |
| GET | `/auth/me` | Current user |
| POST | `/subscriptions/request` | Submit bKash/Nagad TrxID (PENDING) |
| GET | `/subscriptions/status` | Plan, status, remaining days, history |
| GET/PATCH | `/subscriptions/admin/*` | Admin list/approve/reject (ADMIN_EMAILS allowlist; processing a non-PENDING request returns 409) |

---

## Workspace scripts (root)

```bash
npm run dev:backend     # API watch mode (:5001)
npm run dev:web         # Next.js dev (:3000)
npm run dev:mobile      # Expo dev server
npm run build:web       # Next.js production build
npm run build:backend   # Prisma generate + tsc
npm run lint:web        # ESLint (Next core-web-vitals + TS)
npm run typecheck:web   # tsc --noEmit for the web app
npm run prisma:push     # sync PostgreSQL schema (via DIRECT_URL)
npm run test:backend    # backend unit tests (node:test via tsx)
```

## Verification (QA)

With backend + web running:

```bash
node scripts/verify-full-stack.mjs   # pages/assets 200, API health, auth flow, mojibake scan (26 checks)
node scripts/probe-api.mjs           # full API surface + admin/CRM/error paths incl. malformed JSON (32 checks)
node scripts/test-auth.mjs           # register → duplicate 409 → login → subscription lifecycle (15 checks)
node scripts/create-premium-tester.mjs  # provision premium.tester@leadpulse.ai (PRO/ACTIVE) for manual E2E testing
npm run test:backend                   # backend unit tests: password/JWT/Zod/OAuth, CRM schemas, scan-engine parser (31 checks)
```

Visual captures: `qa-screenshots/` (landing/dashboard/auth × desktop/mobile × light/dark).

Full development history: [`docs/WORK_LOG.md`](docs/WORK_LOG.md).

## Deployment

- **Web:** `vercel.json` builds `apps/web` (`npm --prefix apps/web run build`, output `apps/web/.next`). Set `NEXT_PUBLIC_API_URL` to the deployed API and `NEXT_PUBLIC_SITE_URL` to the web domain.
- **API:** `render.yaml` (`apps/backend`, Prisma generate + `db push` at build). Optional Redis for the BullMQ queue: `docker compose up -d redis` locally, `REDIS_URL` on Render.
- Set a strong `JWT_SECRET` everywhere; never commit `.env`.

### Google sign-in setup (optional)

1. In Google Cloud Console, create an **OAuth 2.0 Web client** and add the redirect URI `http://localhost:5001/api/v1/auth/google/callback` (use your deployed API origin in production).
2. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `apps/backend/.env` (see `apps/backend/.env.example`), optionally `GOOGLE_REDIRECT_URI` and `FRONTEND_URL`.
3. Restart the API — the “Continue with Google” buttons on `/signin` and `/signup` activate automatically (`GET /auth/providers` reports `google: true`). First-time Google users are provisioned as FREE/EXPIRED accounts.

## Notes & known limitations

- Redis/BullMQ is optional locally; without it scans run synchronously with disk fallback.
- Live enrichment quality depends on provider API keys in `apps/backend/.env`.
- Dashboard saved leads, pipeline stages, and notes persist in the database for DB-backed leads (browser localStorage is only a fallback cache for sample/local leads when signed out or offline).
- On phones/tablets the dashboard lead filters start collapsed (Show/Hide toggle with active-filter count) so leads are reachable immediately; wide tables scroll horizontally with an on-screen hint.
- Admin surfaces require an admin: DB `isAdmin` flag and/or the `ADMIN_EMAILS` allowlist (dev fallback: any authenticated user while the allowlist is unset — always set `ADMIN_EMAILS` in production). CRM ownership bypass uses strict admins only (DB flag/allowlist, never the dev fallback).

## Author

**rhasan2026g-cell** — [`rhasan2026g@gmail.com`](mailto:rhasan2026g@gmail.com) · GitHub: [@rhasan2026g-cell](https://github.com/rhasan2026g-cell)

## License

All rights reserved. This codebase is proprietary and provided for development/QA purposes within this repository.

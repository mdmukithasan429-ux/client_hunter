# ClientHunter Web — Next.js + Tailwind CSS

Production web application for ClientHunter AI. For the full project history, see [`docs/WORK_LOG.md`](../../docs/WORK_LOG.md) at the repo root. This replaces the former static HTML prototype (`apps/web-legacy` has been removed); all pages are now Next.js App Router routes with server-rendered marketing/auth shells and interactive client components for the dashboard.

## Stack

- **Next.js 16.5** (App Router, React 19, Turbopack build)
- **TypeScript** strict mode
- **Tailwind CSS 3.4** via PostCSS (`tailwind.config.ts`, `postcss.config.mjs`) — compiled at build time, **no CDN script**
- **Fonts:** `next/font/google` self-hosted DM Sans + Inter (no runtime Google requests)
- **Theme:** dark default with persisted light mode (`data-theme="light"`, `lp_theme` in localStorage, applied pre-hydration to prevent FOUC)

## Routes

| Route | File | Description |
| ----- | ---- | ----------- |
| `/` | `src/app/page.tsx` | Landing: hero, live preview, stats, features, how-it-works, platforms, CTA |
| `/signin` | `src/app/signin/` | Sign-in form (loading state, inline errors, "Forgot password?" link, redirect to `/dashboard`) |
| `/forgot-password` | `src/app/forgot-password/` | Request a password-reset link (generic success state, no account enumeration) |
| `/reset-password?token=…` | `src/app/reset-password/` | Set a new password (8-char rule + confirmation), then sign in |
| `/signup` | `src/app/signup/` | Registration form (8-char password rule, duplicate-email handling) |
| `/dashboard?tab=discovery\|pipeline\|analytics\|subscription\|admin` | `src/app/dashboard/` | App workspace (SSR-initialized leads): scan with live SSE progress bar, search/filter/sort (filters collapsed by default below xl behind a Show/Hide toggle with active-count badge), grid/table views (paginated 24-at-a-time + skeleton loading; wide tables scroll horizontally with an on-screen hint), lead drawer with **edit/delete**, AI pitch, add prospect (saved to DB), pipeline stage/saved/notes persisted to the CRM database, bulk save/delete + CRM JSON export, Nova AI chat widget (`components/nova-chat.tsx` → `POST /chat`), pipeline board, analytics, subscription checkout, and an **Admin tab** (`components/admin-panel.tsx`, admins only) with platform stats, user CRUD and subscription approvals. Unimplemented integrations (Salesforce/HubSpot/Sheets/provider connects) are hidden, not stubbed |
| `/auth/success` | `src/app/auth/success/page.tsx` | OAuth landing: records session hint, redirects to `/dashboard` |
| `/features`, `/platforms`, `/how-it-works` | `src/app/<route>/page.tsx` | Marketing detail pages (shared content in `src/lib/site-content.ts`) |
| `/pricing` | `src/app/pricing/` | Public pricing (English, $0 Free / $9 PRO) + FAQ |
| `/privacy`, `/terms` | `src/app/<route>/page.tsx` | Legal pages |
| *(404)* | `src/app/not-found.tsx` | Custom not-found page |

Legacy `.html` URLs redirect permanently (`/dashboard.html` → `/dashboard`, etc.) via `next.config.mjs`.

## Run

```bash
# from repo root (installs all workspaces once)
npm install

# web only
npm run dev:web          # http://localhost:3000
npm run build:web        # production build
npm run start:web        # serve the production build
npm run lint:web         # ESLint (eslint-config-next)
npm run typecheck:web    # tsc --noEmit
```

Set `NEXT_PUBLIC_API_URL` (default `http://localhost:5001/api/v1`) if the Express API runs elsewhere. `NEXT_PUBLIC_SITE_URL` drives canonical/OG metadata.

## API integration (`src/lib/api.ts`)

Typed browser client for the Express backend with credentials included (HTTP-only auth cookie + Bearer fallback):

- `authApi.login/register/me/logout/forgotPassword/resetPassword` — stores a `leadpulse_auth` session hint so signed-out visitors never trigger noisy 401s
- **Google sign-in:** "Continue with Google" buttons on `/signin` and `/signup` (`components/google-button.tsx`) check `GET /auth/providers`; with `GOOGLE_CLIENT_ID/SECRET` configured they redirect through `/auth/google` and return via `/auth/success`, otherwise they show an inline setup notice
- `fetchLeads(limit)` / `scanLeads(...)` — lead list + targeted scans (`POST /leads/scan`)
- `subscriptionApi.status/request` — plan status/history and bKash/Nagad TrxID submission
- `chatApi.send(message, history)` — Nova copilot (`POST /chat`); history excludes the in-flight message to avoid duplication
- `leadsApi.create/update/remove/bulk` — CRM persistence for stage, saved, notes, edits, bulk ops (optimistic UI with revert on server error; sample/local leads stay browser-only and say so)
- `adminApi.stats/users/createUser/updateUser/deleteUser/subscriptions/subscriptionAction` — Admin dashboard data (admin-guarded backend)
- `subscriptionApi.adminList/adminAction` — legacy admin approvals endpoints (superseded in the UI by `adminApi`)
- `ApiError` with status + server message; `friendlyAuthError()` maps 401/409 to clear UI copy

Dashboard data degrades gracefully: if the API is unreachable it falls back to sample workspace leads (`src/lib/sample-leads.ts`) and clearly labels the source.

## Design system

- **Palette:** Warm Orange `#F47B35`, Midnight Navy `#10243B`, Cream `#FFF5E9`, Indigo `#6366F1` → Violet `#8B5CF6`, exposed as Tailwind theme colors (`brand`, `surface`, `ink`, `line`, `accent`) backed by CSS variables in `globals.css` for light/dark switching.
- **Motion:** page/view enter-leave + staggered rises (Tailwind keyframes), scroll reveals via `components/reveal.tsx` (IntersectionObserver, JS-gated), all respecting `prefers-reduced-motion`.
- **Accessibility:** skip link, semantic landmarks, ARIA tabs with roving tabindex, labelled dialogs/drawers, focus-visible rings, labelled form controls.

## Layout

```
src/
├── app/
│   ├── layout.tsx        fonts, metadata, theme init script
│   ├── globals.css       Tailwind + design tokens + reveal styles
│   ├── page.tsx          landing
│   ├── signin/ signup/   page + client form (Suspense for useSearchParams)
│   ├── auth/success/     OAuth landing page
│   ├── features/ platforms/ how-it-works/ pricing/ privacy/ terms/
│   ├── loading.tsx       route skeleton
│   ├── not-found.tsx     custom 404
│   └── dashboard/        SSR page + loading.tsx + dashboard-client.tsx
├── components/
│   ├── brand-icon.tsx    LeadPulseIcon + feature icons + BrandLogo (signature brand mark)
│   ├── brand.tsx         BrandMark (header/footer lockup)
│   ├── site-header.tsx, site-footer.tsx, page-shell.tsx
│   ├── theme-toggle.tsx (useSyncExternalStore on data-theme)
│   ├── reveal.tsx        shared-observer scroll reveals
│   ├── google-button.tsx OAuth entry button (providers-aware)
│   ├── auth-shell.tsx
│   └── subscription-panel.tsx  pricing, status, checkout, admin approvals
└── lib/
    ├── api.ts            typed API client + session hint helpers
    ├── types.ts          Lead/AuthUser/Subscription types
    ├── lead-utils.ts     scoring, stages, tags, CSV export, profile URL normalization
    ├── site-content.ts   shared features/steps/platforms content
    └── sample-leads.ts   offline fallback dataset
public/favicon.svg   signature brand mark (matches LeadPulseIcon default variant)
```

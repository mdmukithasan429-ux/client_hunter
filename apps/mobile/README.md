# ClientHunter Mobile — React Native (Expo) + TypeScript

Mobile client for ClientHunter AI: landing, dashboard, leads, lead details, sign-in/sign-up, subscription checkout (bKash/Nagad), and settings. For the full project history, see [`docs/WORK_LOG.md`](../../docs/WORK_LOG.md) at the repo root. Styled with **NativeWind (Tailwind CSS v4-style utilities for React Native)** and **DM Sans**.

## Stack

- **Expo 54** + React Native 0.81 + React 19
- **TypeScript** (strict) — `npm run typecheck`
- **Navigation:** React Navigation (native stack + bottom tabs)
- **Styling:** NativeWind (`tailwind.config.js`, `metro.config.js` via `withNativeWind`, `global.css`)
- **Fonts:** DM Sans via `@expo-google-fonts/dm-sans` (loaded in `App.tsx`, no flash of fallback)
- **Session storage:** AsyncStorage (`src/services/storage.ts`)
- **App icon:** signature ClientHunter mark (`assets/icon.png`, adaptive icon + splash in `app.json`)

## Screens & navigation

Stack (`RootNavigator`): **Landing → SignIn / SignUp → Main (tabs) → LeadDetail**

Tabs: **Dashboard · Leads · Subscription · Settings**

| Screen | Purpose |
| ------ | ------- |
| `LandingScreen` | Hero, pipeline preview, feature grid; Sign In entry |
| `SignInScreen` / `SignUpScreen` | Email/password auth with loading state, inline errors (Bengali + English friendly messages), duplicate-email handling |
| `DashboardScreen` | Metrics, API status pill, recent activity, pipeline snapshot computed live from API leads when online (sample values offline), pull-to-refresh |
| `LeadsScreen` | Searchable lead list (API data when available, sample fallback offline) |
| `LeadDetailScreen` | Contact details, notes, Compose Email / Open LinkedIn actions |
| `SubscriptionScreen` | English pricing (Free $0 / PRO $9), current-plan status, bKash/Nagad TrxID submission |
| `SettingsScreen` | API base URL + live health check, stack summary |

## Theming

- `src/theme/colors.ts` exports a dark palette (`colors`) and a light companion (`lightColors`: navy text on cream, deepened muted greys for contrast) selected via `getColors(mode)`.
- `ThemeContext` provides `{ mode, colors, toggle }`; auth/subscription screens consume it with `useTheme()`. Older screens use the dark palette constants directly.
- Brand accents shared with web: orange `#F47B35`, navy `#10243B`, cream `#FFF5E9`.

## API client (`src/services/api.ts`)

- Base URL: `EXPO_PUBLIC_API_URL` override → platform default (`http://localhost:5001/api/v1`, Android emulator `http://10.0.2.2:5001/api/v1`); normalized to a single `/api/v1` suffix.
- Token-aware `apiFetch` (Bearer header + `credentials: 'include'`), typed `ApiError` with status, envelope unwrapping (`{data}`, `{data:{data}}`, arrays).
- `authApi` (login/register/me/persist/logout) and `subscriptionApi` (request/status) map UI shapes to the backend contract (`paymentMethod: 'bkash'|'nagad'`, `plan: 'PRO'|'ENTERPRISE'`).
- **Offline/demo fallback:** if the backend auth/subscription endpoints are unreachable (network/404/501), a local demo session is used so the app stays explorable; set `EXPO_PUBLIC_DEMO_AUTH=false` to surface raw errors.
- **Ownership-scoped leads:** with a real account token, `GET /leads` returns only that account's leads (server-scoped); the demo/offline mode shows sample data instead.

## Run

```bash
npm install
npm run start          # Expo dev server (scan QR with Expo Go)
npm run web            # run in browser via react-native-web
npm run android        # Android emulator/device
npm run ios            # iOS simulator (macOS)
npm run typecheck      # tsc --noEmit
```

Set the API URL when the backend isn't on the default host:

```bash
EXPO_PUBLIC_API_URL=http://192.168.1.10:5001/api/v1 npm run start
```

## Project layout

```
App.tsx               font loading, providers, navigation container
assets/icon.png       app/adaptive/splash icon (brand mark)
index.ts              registerRootComponent
src/
├── screens/          Landing, Dashboard, Leads, LeadDetail, SignIn, SignUp, Subscription, Settings
├── navigation/       RootNavigator (stack + tabs)
├── services/         api.ts (HTTP + auth/subscription), storage.ts (AsyncStorage)
├── theme/            colors.ts, ThemeContext.tsx, navigation.ts
├── components/       UI.tsx (Card, Pill, PrimaryButton, StatCard, SectionTitle)
├── data/             mock.ts (sample leads/metrics)
└── types/            Lead, LeadStatus, MetricCard
global.css            Tailwind directives (NativeWind input)
tailwind.config.js    brand palette + content globs
metro.config.js       withNativeWind wrapper
```

> Note on `className` types: this is an npm-workspaces repo, so NativeWind's upstream type augmentation binds to its nested react-native copy. `nativewind-env.d.ts` mirrors the augmentation locally (as a module file) so `className` props type-check against the hoisted react-native.

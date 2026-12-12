# Fonts Directory (legacy assets)

This directory contains **legacy FontAwesome** font files (`fa-brands-*`, `fa-regular-*`, `fa-solid-*` in eot/svg/ttf/woff/woff2) carried over from the original project layout.

## Current font loading

LeadPulse AI does **not** load fonts from this directory:

- **Web:** DM Sans (headings) + Inter (body) self-hosted via `next/font/google` in the Next.js app (`apps/web/src/app/layout.tsx`).
- **Mobile:** DM Sans via `@expo-google-fonts/dm-sans` (see `apps/mobile/App.tsx`).
- **Icons:** inline SVG (no icon-font dependency), so FontAwesome is not required at runtime.

## Disposition

These files are unused leftovers kept for reference. They may be deleted safely — nothing in `apps/backend`, `apps/web`, or `apps/mobile` references them. If self-hosted fonts are ever needed, prefer subset `woff2` files under `apps/web/public/` loaded with `next/font/local`.

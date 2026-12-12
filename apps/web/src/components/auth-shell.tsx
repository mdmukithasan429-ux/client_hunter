import Link from "next/link";
import type { ReactNode } from "react";
import { BrandMark } from "./brand";
import { ThemeToggle } from "./theme-toggle";

const POINTS = [
  { label: "24.8M+ verified B2B contacts", icon: "search" },
  { label: "99.4% email deliverability", icon: "shield" },
  { label: "AI-powered intent scoring", icon: "bolt" },
] as const;

function PointIcon({ kind }: { kind: (typeof POINTS)[number]["icon"] }) {
  if (kind === "shield") {
    return (
      <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0 text-brand-orange">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <polyline points="9 12 11 14 15 10" />
      </svg>
    );
  }
  if (kind === "bolt") {
    return (
      <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" className="h-5 w-5 shrink-0 text-brand-orange">
        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-5 w-5 shrink-0 text-brand-orange">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="animate-page-in">
      <div className="fixed right-4 top-4 z-50">
        <ThemeToggle />
      </div>
      <div className="grid min-h-screen lg:grid-cols-2">
        <aside className="relative hidden overflow-hidden bg-[#0a1020] p-12 text-white lg:flex lg:flex-col">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 70% 50% at 20% 0%, rgba(99,102,241,.35), transparent), radial-gradient(ellipse 60% 45% at 90% 100%, rgba(244,123,53,.22), transparent)",
            }}
          />
          <Link href="/" className="relative w-fit rounded-lg" aria-label="LeadPulse AI home">
            <span className="text-white [&_.text-ink-primary]:!text-white">
              <BrandMark />
            </span>
          </Link>
          <div className="relative mt-auto max-w-xl">
            <h2 className="font-display text-5xl font-black leading-[1.05] tracking-tight">
              Your next 100 customers are already out there.
              <span className="block text-brand-orange">Go find them.</span>
            </h2>
            <p className="mt-5 max-w-md text-[17px] leading-relaxed text-slate-300">
              Real-time B2B discovery, triple-layer email verification, AI intent scoring and
              personalized outreach — all in one workspace.
            </p>
            <ul className="mt-8 space-y-3.5">
              {POINTS.map((point) => (
                <li key={point.label} className="flex items-center gap-3 text-[15px] font-medium text-slate-200">
                  <PointIcon kind={point.icon} />
                  {point.label}
                </li>
              ))}
            </ul>
          </div>
          <p className="relative mt-14 text-sm text-slate-400">© 2026 LeadPulse AI · Built for B2B growth teams</p>
        </aside>

        <main id="main-content" className="flex items-center justify-center px-5 py-14 sm:px-10">
          <div className="w-full max-w-[440px] animate-rise-in">
            <Link href="/" className="mb-8 inline-flex rounded-lg lg:hidden" aria-label="LeadPulse AI home">
              <BrandMark />
            </Link>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

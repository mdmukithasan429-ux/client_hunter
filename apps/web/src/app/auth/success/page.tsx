"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AUTH_HINT_KEY, authApi } from "@/lib/api";

function AuthSuccessInner() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    let cancelled = false;
    const code = searchParams?.get("code")?.trim() || "";

    void (async () => {
      if (code) {
        try {
          await authApi.exchangeOAuthCode(code);
        } catch {
          // If exchange fails (e.g. already consumed), fall back to cookie session hint.
          try {
            window.localStorage.setItem(AUTH_HINT_KEY, JSON.stringify({ oauth: true, at: Date.now() }));
          } catch {
            // Storage unavailable; the HTTP-only cookie alone still authenticates same-site calls.
          }
        }
      } else {
        try {
          window.localStorage.setItem(AUTH_HINT_KEY, JSON.stringify({ oauth: true, at: Date.now() }));
        } catch {
          // Storage unavailable; the cookie alone still authenticates API calls.
        }
      }

      if (!cancelled) {
        router.replace("/dashboard");
        router.refresh();
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [router, searchParams]);

  return (
    <main id="main-content" className="shell-container flex min-h-[70vh] flex-col items-center justify-center py-24 text-center">
      <span aria-hidden="true" className="h-10 w-10 animate-spin rounded-full border-[3px] border-accent-soft border-t-accent" />
      <h1 className="mt-6 font-display text-2xl font-extrabold text-ink-primary">Signing you in…</h1>
      <p className="mt-2 text-ink-secondary">Taking you to your workspace.</p>
    </main>
  );
}

/**
 * OAuth landing page: exchanges the single-use redirect code (when present)
 * for a session token so cross-origin SPAs work even if third-party cookies
 * are blocked, then continues to the dashboard.
 */
export default function AuthSuccessPage() {
  return (
    <Suspense
      fallback={
        <main id="main-content" className="shell-container flex min-h-[70vh] flex-col items-center justify-center py-24 text-center">
          <span aria-hidden="true" className="h-10 w-10 animate-spin rounded-full border-[3px] border-accent-soft border-t-accent" />
          <h1 className="mt-6 font-display text-2xl font-extrabold text-ink-primary">Signing you in…</h1>
          <p className="mt-2 text-ink-secondary">Taking you to your workspace.</p>
        </main>
      }
    >
      <AuthSuccessInner />
    </Suspense>
  );
}

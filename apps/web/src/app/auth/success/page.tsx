"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AUTH_HINT_KEY } from "@/lib/api";

/**
 * OAuth landing page: the backend has already set the HTTP-only session
 * cookie; record the same session hint the email flow uses, then continue
 * to the dashboard so the workspace recognizes the signed-in state.
 */
export default function AuthSuccessPage() {
  const router = useRouter();

  useEffect(() => {
    try {
      window.localStorage.setItem(AUTH_HINT_KEY, JSON.stringify({ oauth: true, at: Date.now() }));
    } catch {
      // Storage unavailable; the cookie alone still authenticates API calls.
    }
    router.replace("/dashboard");
    router.refresh();
  }, [router]);

  return (
    <main id="main-content" className="shell-container flex min-h-[70vh] flex-col items-center justify-center py-24 text-center">
      <span aria-hidden="true" className="h-10 w-10 animate-spin rounded-full border-[3px] border-accent-soft border-t-accent" />
      <h1 className="mt-6 font-display text-2xl font-extrabold text-ink-primary">Signing you in…</h1>
      <p className="mt-2 text-ink-secondary">Taking you to your workspace.</p>
    </main>
  );
}

"use client";

import { useEffect, useState } from "react";
import { API_BASE_URL } from "@/lib/api";

function GoogleIcon() {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" className="h-5 w-5 shrink-0">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.83z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A11 11 0 0 0 2.18 7.06l3.66 2.83c.87-2.6 3.3-4.51 6.16-4.51z" />
    </svg>
  );
}

export function GoogleButton({ mode }: { mode: "signin" | "signup" }) {
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_BASE_URL}/auth/providers`, { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!cancelled) setConfigured(Boolean(json?.data?.google));
      })
      .catch(() => {
        if (!cancelled) setConfigured(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function onClick() {
    if (configured) {
      // External OAuth endpoint on the API origin — full-page navigation is required.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.href = `${API_BASE_URL}/auth/google`;
      return;
    }
    setNotice("Google sign-in isn't configured on this server yet. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in the backend .env, then restart the API.");
  }

  const label = mode === "signin" ? "Continue with Google" : "Sign up with Google";

  return (
    <div className="mt-6">
      <div className="flex items-center gap-3" aria-hidden="true">
        <span className="h-px flex-1" style={{ background: "var(--app-border)" }} />
        <span className="text-xs font-bold uppercase tracking-[0.12em] text-ink-muted">or</span>
        <span className="h-px flex-1" style={{ background: "var(--app-border)" }} />
      </div>
      <button
        type="button"
        onClick={onClick}
        aria-describedby={notice ? "google-button-notice" : undefined}
        className="btn-secondary mt-4 w-full !py-3.5 !text-[15px]"
      >
        <GoogleIcon />
        {label}
      </button>
      {notice && (
        <p id="google-button-notice" role="status" className="mt-3 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm font-medium text-amber-300">
          {notice}
        </p>
      )}
    </div>
  );
}

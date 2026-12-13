"use client";

import { useEffect, useState } from "react";
import { getApiBaseUrl } from "@/lib/api";
import { AppleBrandLogo, GoogleBrandLogo } from "./brand-icon";

/**
 * Branded social OAuth row (Google + Apple) for the auth pages.
 * Google becomes a live redirect when the backend reports it configured via
 * GET /auth/providers; Apple shows a setup notice until an Apple OAuth
 * endpoint is configured on the API.
 */
export function GoogleButton({ mode }: { mode: "signin" | "signup" }) {
  const [googleConfigured, setGoogleConfigured] = useState<boolean | null>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch(`${getApiBaseUrl()}/auth/providers`, { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!cancelled) setGoogleConfigured(Boolean(json?.data?.google));
      })
      .catch(() => {
        if (!cancelled) setGoogleConfigured(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function onGoogleClick() {
    if (googleConfigured === false) {
      setNotice(
        "Google sign-in isn't configured on this server yet. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in the backend .env, then restart the API.",
      );
      return;
    }
    // External OAuth endpoint on the API origin — full-page navigation is required.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = `${getApiBaseUrl()}/auth/google`;
  }

  function onAppleClick() {
    setNotice(
      "Apple sign-in isn't configured on this server yet — the API's /auth/apple endpoint returns not-configured until Apple Developer OAuth credentials are set up. Email sign-in works meanwhile.",
    );
  }

  const verb = mode === "signin" ? "Continue" : "Sign up";

  return (
    <div className="mt-6">
      <div className="flex items-center gap-3" aria-hidden="true">
        <span className="h-px flex-1" style={{ background: "var(--app-border)" }} />
        <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">or continue another way</span>
        <span className="h-px flex-1" style={{ background: "var(--app-border)" }} />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={onGoogleClick}
          aria-describedby={notice ? "oauth-button-notice" : undefined}
          className="btn-secondary w-full !py-3 text-[13px]"
        >
          <GoogleBrandLogo className="h-[18px] w-[18px] shrink-0" />
          {verb} with Google
        </button>
        <button
          type="button"
          onClick={onAppleClick}
          aria-describedby={notice ? "oauth-button-notice" : undefined}
          className="btn-secondary w-full !py-3 text-[13px]"
        >
          <AppleBrandLogo className="h-[18px] w-[18px] shrink-0" />
          {verb} with Apple
        </button>
      </div>

      {notice && (
        <p id="oauth-button-notice" role="status" className="mt-3 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm font-medium text-amber-300">
          {notice}
        </p>
      )}
    </div>
  );
}

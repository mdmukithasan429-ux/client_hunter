"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { BrandLogo } from "@/components/brand-icon";
import { GoogleButton } from "@/components/google-button";
import { useIsLightTheme } from "@/components/theme-toggle";
import { authApi, friendlyAuthError } from "@/lib/api";

export function SignUpForm() {
  const router = useRouter();
  const isLight = useIsLightTheme();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [pending, setPending] = useState(false);

  const searchParams = useSearchParams();
  const oauthCode = searchParams?.get("error");
  const oauthError =
    oauthCode === "google_not_configured"
      ? "Google sign-up isn't configured on this server yet. Use email below, or set GOOGLE_CLIENT_ID/SECRET in the backend .env."
      : oauthCode === "google_state"
        ? "Google sign-up session expired. Please try again."
        : oauthCode === "google_unverified"
          ? "Your Google account email is not verified. Please verify it with Google or sign up with email."
          : oauthCode === "account_disabled"
            ? "This account has been disabled. Contact support."
            : oauthCode === "google_failed"
              ? "Google sign-up failed. Please try again or use email."
              : "";
  const error = submitError || oauthError;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      setSubmitError("Please enter your work email.");
      return;
    }
    if (password.length < 8) {
      setSubmitError("Password must be at least 8 characters long.");
      return;
    }

    setPending(true);
    setSubmitError("");
    try {
      await authApi.register(name, normalizedEmail, password);
      router.push("/dashboard");
      router.refresh();
    } catch (cause) {
      setSubmitError(friendlyAuthError(cause, "register"));
      setPending(false);
    }
  }

  return (
    <div className="glass-panel animate-rise-in p-7 sm:p-9">
      <div className="mb-6 flex justify-center">
        <BrandLogo variant="auth" theme={isLight ? "light" : "dark"} animated={false} />
      </div>
      <h1 className="text-center font-display text-3xl font-black tracking-tight text-ink-primary">Create your workspace</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-ink-secondary">
        Start free. Discover, verify and reach out to your first B2B prospects in minutes.
      </p>

      {error && (
        <p role="alert" className="mt-5 rounded-xl border border-rose-400/30 bg-rose-400/10 px-4 py-3 text-sm font-semibold text-rose-300">
          {error}
        </p>
      )}

      <form onSubmit={onSubmit} className="mt-7 space-y-5" noValidate>
        <div>
          <label htmlFor="signup-name" className="field-label">
            Full name
          </label>
          <input
            id="signup-name"
            name="name"
            type="text"
            autoComplete="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Jordan Miller"
            className="field-input"
          />
        </div>
        <div>
          <label htmlFor="signup-email" className="field-label">
            Work Email
          </label>
          <input
            id="signup-email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@company.com"
            className="field-input"
          />
        </div>
        <div>
          <label htmlFor="signup-password" className="field-label">
            Password
          </label>
          <input
            id="signup-password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="At least 8 characters"
            className="field-input"
          />
          <p className="mt-2 text-[13px] text-ink-muted">Your account starts on the FREE plan. Upgrade anytime from the dashboard.</p>
        </div>

        <button type="submit" disabled={pending} className="btn-primary w-full !py-3.5 !text-[15px]">
          {pending && (
            <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
          )}
          {pending ? "Creating account…" : "Create Account"}
        </button>
      </form>

      <GoogleButton mode="signup" />

      <p className="mt-6 text-center text-sm text-ink-secondary">
        Already registered?{" "}
        <Link href="/signin" className="font-bold text-ink-primary underline decoration-brand-orange decoration-2 underline-offset-4 transition hover:text-brand-orange">
          Sign in here
        </Link>
      </p>
      <p className="mt-4 text-center">
        <Link href="/" className="text-sm font-semibold text-ink-muted transition hover:text-ink-primary">
          ← Back to home
        </Link>
      </p>
    </div>
  );
}

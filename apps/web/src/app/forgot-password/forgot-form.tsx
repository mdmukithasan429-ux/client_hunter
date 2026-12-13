"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/brand-icon";
import { useIsLightTheme } from "@/components/theme-toggle";
import { authApi } from "@/lib/api";

export function ForgotPasswordForm() {
  const isLight = useIsLightTheme();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    try {
      await authApi.forgotPassword(email);
    } catch {
      // Generic success state either way (no account enumeration).
    } finally {
      setPending(false);
      setSent(true);
    }
  }

  return (
    <div className="glass-panel animate-rise-in p-7 sm:p-9">
      <div className="mb-6 flex justify-center">
        <BrandLogo variant="auth" theme={isLight ? "light" : "dark"} animated={false} />
      </div>
      <h1 className="text-center font-display text-3xl font-black tracking-tight text-ink-primary">Forgot password?</h1>
      <p className="mt-2 text-center text-[15px] leading-relaxed text-ink-secondary">
        Enter your work email and we’ll send you a reset link (valid 30 minutes).
      </p>

      {sent ? (
        <p role="status" className="mt-6 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-sm font-semibold text-emerald-300">
          If an account exists for that email, a reset link is on its way. Check your inbox (and spam folder).
        </p>
      ) : (
        <form onSubmit={onSubmit} className="mt-7 space-y-5">
          <div>
            <label htmlFor="forgot-email" className="field-label">Work Email</label>
            <input
              id="forgot-email"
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
          <button type="submit" disabled={pending} className="btn-primary w-full !py-3.5 !text-[15px]">
            {pending && <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
            {pending ? "Sending…" : "Send Reset Link"}
          </button>
        </form>
      )}

      <p className="mt-6 text-center text-sm text-ink-secondary">
        Remembered it?{" "}
        <Link href="/signin" className="font-bold text-ink-primary underline decoration-brand-orange decoration-2 underline-offset-4 transition hover:text-brand-orange">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}

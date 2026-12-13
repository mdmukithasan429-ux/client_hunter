"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { BrandLogo } from "@/components/brand-icon";
import { useIsLightTheme } from "@/components/theme-toggle";
import { authApi } from "@/lib/api";

export function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isLight = useIsLightTheme();
  const token = searchParams?.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (!token) {
      setError("This reset link is missing its token. Request a new one.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setPending(true);
    setError("");
    try {
      await authApi.resetPassword(token, password);
      router.push("/signin?reset=1");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Reset failed. Please request a new link.");
      setPending(false);
    }
  }

  return (
    <div className="glass-panel animate-rise-in p-7 sm:p-9">
      <div className="mb-6 flex justify-center">
        <BrandLogo variant="auth" theme={isLight ? "light" : "dark"} animated={false} />
      </div>
      <h1 className="text-center font-display text-3xl font-black tracking-tight text-ink-primary">Set a new password</h1>
      <p className="mt-2 text-center text-[15px] leading-relaxed text-ink-secondary">
        Choose a new password for your workspace (at least 8 characters).
      </p>

      {error && (
        <p role="alert" className="mt-5 rounded-xl border border-rose-400/30 bg-rose-400/10 px-4 py-3 text-sm font-semibold text-rose-300">
          {error}
        </p>
      )}

      <form onSubmit={onSubmit} className="mt-7 space-y-5">
        <div>
          <label htmlFor="reset-password" className="field-label">New password</label>
          <input
            id="reset-password"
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
        </div>
        <div>
          <label htmlFor="reset-confirm" className="field-label">Confirm new password</label>
          <input
            id="reset-confirm"
            name="confirm"
            type="password"
            autoComplete="new-password"
            required
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
            placeholder="Repeat the new password"
            className="field-input"
          />
        </div>
        <button type="submit" disabled={pending} className="btn-primary w-full !py-3.5 !text-[15px]">
          {pending && <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
          {pending ? "Updating…" : "Update Password"}
        </button>
      </form>

      <p className="mt-6 text-center">
        <Link href="/forgot-password" className="text-sm font-semibold text-ink-muted transition hover:text-ink-primary">
          Request a new reset link
        </Link>
      </p>
    </div>
  );
}

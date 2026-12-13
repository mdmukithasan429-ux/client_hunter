"use client";

import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { ApiError, clearSessionHint, hasSessionHint, subscriptionApi } from "@/lib/api";
import type { PaymentMethod, SubscriptionPlan, SubscriptionRecord, SubscriptionStatus } from "@/lib/types";

interface SubscriptionPanelProps {
  notify: (message: string, tone?: "success" | "info" | "error") => void;
  isAdmin?: boolean;
}

const PLANS = [
  {
    id: "FREE" as const,
    badge: "Free Plan",
    amount: "$0",
    period: "/month",
    note: "Free forever — no card required",
    features: ["50 lead searches per day", "Basic email verification", "1 data platform", "CSV export", "Community support"],
  },
  {
    id: "PRO" as const,
    badge: "PRO Subscription",
    amount: "$9",
    period: "/month",
    note: "Billed ৳999/month via bKash or Nagad",
    features: ["Unlimited lead searches", "Triple-layer email verification (MX + SMTP)", "All data platforms", "AI intent scoring & outreach", "Pipeline & analytics", "Priority support"],
    featured: true,
  },
];

export function SubscriptionPanel({ notify, isAdmin = false }: SubscriptionPanelProps) {
  const [status, setStatus] = useState<SubscriptionStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [signedOut, setSignedOut] = useState(false);
  const [checkoutPlan, setCheckoutPlan] = useState<SubscriptionPlan | null>(null);
  const [method, setMethod] = useState<PaymentMethod>("bkash");
  const [transactionId, setTransactionId] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [adminSubs, setAdminSubs] = useState<SubscriptionRecord[]>([]);
  const [adminBusyId, setAdminBusyId] = useState<string | null>(null);

  const loadStatus = useCallback(async () => {
    if (!hasSessionHint()) {
      setSignedOut(true);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const result = await subscriptionApi.status();
      setStatus(result);
      setSignedOut(false);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) {
        clearSessionHint();
        setSignedOut(true);
        setStatus(null);
      } else {
        notify(cause instanceof Error ? cause.message : "Subscription status unavailable.", "error");
      }
    } finally {
      setLoading(false);
    }
  }, [notify]);

  const loadAdminList = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const list = await subscriptionApi.adminList();
      setAdminSubs(list.filter((item) => item.status === "PENDING"));
    } catch {
      setAdminSubs([]);
    }
  }, [isAdmin]);

  useEffect(() => {
    // One-time status fetch on mount / when the session hint changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadStatus();
    void loadAdminList();
  }, [loadStatus, loadAdminList]);

  async function handleAdminAction(id: string, action: "approve" | "reject") {
    if (adminBusyId) return;
    setAdminBusyId(id);
    try {
      await subscriptionApi.adminAction(id, action);
      notify(action === "approve" ? "Subscription approved and activated for 30 days." : "Subscription request rejected.", "success");
      await Promise.all([loadStatus(), loadAdminList()]);
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : "Admin action failed.", "error");
    } finally {
      setAdminBusyId(null);
    }
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!checkoutPlan || submitting) return;
    const trx = transactionId.trim();
    if (trx.length < 3) {
      setError("Please enter a Transaction ID (at least 3 characters).");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      await subscriptionApi.request({ transactionId: trx, paymentMethod: method, plan: checkoutPlan });
      setCheckoutPlan(null);
      setTransactionId("");
      notify("Payment request submitted. Your plan will update after verification.", "success");
      await loadStatus();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Network error — please try again।");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section aria-labelledby="subscription-heading" className="animate-view-enter">
      <div className="glass-panel p-6 sm:p-8" style={{ background: "var(--app-card-solid)" }}>
        <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-brand-orange">Subscription</p>
        <h2 id="subscription-heading" className="mt-2 font-display text-3xl font-black tracking-tight text-ink-primary">
          Subscription & Plans
        </h2>
        <p className="mt-2 max-w-2xl text-ink-secondary">
          Pay with bKash or Nagad, then submit your Transaction ID. After admin verification your plan activates for 30 days.
        </p>

        <div className="mt-8 grid gap-5 lg:grid-cols-2">
          {PLANS.map((plan) => {
            const isCurrent = status?.plan === plan.id;
            return (
              <article
                key={plan.id}
                className={`flex flex-col rounded-3xl border p-7 ${plan.featured ? "shadow-glow" : ""}`}
                style={{
                  borderColor: plan.featured ? "rgba(244,123,53,.45)" : "var(--app-border)",
                  background: plan.featured
                    ? "linear-gradient(160deg, rgba(244,123,53,.10), var(--app-card-solid))"
                    : "var(--app-elevated)",
                }}
              >
                <h3 className="flex items-center gap-2 font-display text-lg font-extrabold text-ink-primary">
                  <span className={plan.featured ? "text-brand-orange" : "text-ink-muted"}>$</span>
                  {plan.badge}
                </h3>
                <p className="mt-4 font-display text-5xl font-black tracking-tight text-ink-primary">
                  {plan.amount}
                  <span className="ml-1 text-base font-semibold text-ink-muted">{plan.period}</span>
                </p>
                <p className="mt-1 text-sm text-ink-muted">{plan.note}</p>
                <ul className="mt-6 flex-1 space-y-3 text-[15px] text-ink-secondary">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5">
                      <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                      {feature}
                    </li>
                  ))}
                </ul>
                {plan.id === "FREE" ? (
                  <button type="button" onClick={() => notify("You are currently on the Free plan.", "info")} className="btn-secondary mt-8 w-full">
                    {status?.plan && status.plan !== "FREE" ? "Free Plan" : "Current Plan"}
                  </button>
                ) : (
                  <button type="button" onClick={() => { setError(""); setCheckoutPlan(plan.id); }} className="btn-primary mt-8 w-full">
                    Upgrade to PRO
                  </button>
                )}
                {isCurrent && <p className="mt-3 text-center text-sm font-bold text-emerald-400">Current plan is active</p>}
              </article>
            );
          })}
        </div>

        <div className="mt-6 rounded-2xl border p-5" style={{ borderColor: "var(--app-border)", background: "var(--app-elevated)" }}>
          <h3 className="text-base font-extrabold text-ink-primary">Current plan status</h3>
          {loading ? (
            <p className="mt-2 text-sm text-ink-muted">Loading…</p>
          ) : signedOut || !status ? (
            <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
              To view your subscription status{" "}
              <Link href="/signin" className="font-bold text-brand-orange underline underline-offset-4">
                sign in
              </Link>{" "}
              .
            </p>
          ) : (
            <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-4">
              <div>
                <dt className="font-semibold text-ink-muted">Plan</dt>
                <dd className="mt-0.5 font-extrabold text-ink-primary">{status.plan}</dd>
              </div>
              <div>
                <dt className="font-semibold text-ink-muted">Status</dt>
                <dd className="mt-0.5 font-extrabold text-ink-primary">{status.subStatus}</dd>
              </div>
              <div>
                <dt className="font-semibold text-ink-muted">Expires</dt>
                <dd className="mt-0.5 font-bold text-ink-primary">
                  {status.subExpiresAt ? new Date(status.subExpiresAt).toLocaleDateString("en-GB") : "—"}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-ink-muted">Days remaining</dt>
                <dd className="mt-0.5 font-extrabold text-brand-orange">{status.remainingDays}</dd>
              </div>
            </dl>
          )}

          {isAdmin && (
            <div className="mt-6 rounded-2xl border border-brand-orange/30 bg-brand-orange/5 p-4">
              <h4 className="text-sm font-extrabold uppercase tracking-wide text-brand-orange">Admin — pending approvals</h4>
              {adminSubs.length === 0 ? (
                <p className="mt-2 text-sm text-ink-muted">No pending subscription requests.</p>
              ) : (
                <ul className="mt-3 space-y-2.5">
                  {adminSubs.map((item) => (
                    <li key={item.id} className="flex flex-wrap items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm" style={{ borderColor: "var(--app-border)", background: "var(--app-elevated)" }}>
                      <span className="min-w-0 flex-1 font-semibold text-ink-primary">
                        {item.plan} · {String(item.paymentMethod).toUpperCase()} · {item.transactionId}
                        <span className="block text-xs font-medium text-ink-muted">Amount ৳{item.amount}</span>
                      </span>
                      <button
                        type="button"
                        disabled={adminBusyId === item.id}
                        onClick={() => void handleAdminAction(item.id, "approve")}
                        className="btn-primary !px-3.5 !py-2 text-[13px]"
                      >
                        {adminBusyId === item.id ? "Working…" : "Approve"}
                      </button>
                      <button
                        type="button"
                        disabled={adminBusyId === item.id}
                        onClick={() => void handleAdminAction(item.id, "reject")}
                        className="btn-secondary !px-3.5 !py-2 text-[13px]"
                      >
                        Reject
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <h4 className="mt-6 text-sm font-extrabold uppercase tracking-wide text-ink-muted">History</h4>
          {status && status.history.length > 0 ? (
            <ul className="mt-3 divide-y" style={{ borderColor: "var(--app-border)" }}>
              {status.history.slice(0, 6).map((item) => (
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm" style={{ borderColor: "var(--app-border)" }}>
                  <span className="font-medium text-ink-secondary">
                    {item.createdAt ? new Date(item.createdAt).toLocaleDateString("en-GB") : "—"} · {item.paymentMethod.toUpperCase()} · {item.transactionId}
                  </span>
                  <span className="chip">{item.status}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-ink-muted">No subscription history yet.</p>
          )}
        </div>
      </div>

      {checkoutPlan && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="presentation">
          <button
            type="button"
            aria-label="Close checkout"
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setCheckoutPlan(null)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="checkout-title"
            className="glass-panel animate-view-enter relative w-full max-w-lg p-7"
            style={{ background: "var(--app-card-solid)" }}
          >
            <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-brand-orange">Checkout · {checkoutPlan}</p>
            <h3 id="checkout-title" className="mt-2 font-display text-2xl font-black text-ink-primary">
              Payment & Plan Upgrade
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
              Complete your payment and enter the Transaction ID. After verification, your {checkoutPlan} plan activates for 30 days.
            </p>

            <form onSubmit={onSubmit} className="mt-6 space-y-5" noValidate>
              <fieldset>
                <legend className="field-label">Payment method</legend>
                <div className="grid grid-cols-3 gap-2.5">
                  {(["bkash", "nagad", "gateway"] as PaymentMethod[]).map((option) => (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={method === option}
                      onClick={() => { setMethod(option); setError(""); }}
                      className={`rounded-xl border px-3 py-3 text-sm font-extrabold uppercase transition ${
                        method === option
                          ? "border-brand-orange bg-brand-orange/15 text-brand-orange"
                          : "text-ink-secondary hover:text-ink-primary"
                      }`}
                      style={{ borderColor: method === option ? "rgba(244,123,53,.5)" : "var(--app-border)" }}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </fieldset>

              <div>
                <label htmlFor="checkout-trx" className="field-label">
                  Transaction ID (TrxID)
                </label>
                <input
                  id="checkout-trx"
                  value={transactionId}
                  onChange={(event) => setTransactionId(event.target.value)}
                  placeholder="e.g. 9HX7K2LMNP"
                  autoComplete="off"
                  className="field-input"
                  required
                />
              </div>

              {error && (
                <p role="alert" className="rounded-xl border border-rose-400/30 bg-rose-400/10 px-4 py-3 text-sm font-semibold text-rose-300">
                  {error}
                </p>
              )}

              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <button type="button" className="btn-secondary" onClick={() => setCheckoutPlan(null)} disabled={submitting}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting && <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
                  {submitting ? "Submitting…" : "Submit"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

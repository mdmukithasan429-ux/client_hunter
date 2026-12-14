"use client";

import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { ApiError, adminApi } from "@/lib/api";
import type { AdminStats, AdminUser, SubscriptionRecord } from "@/lib/types";

interface AdminPanelProps {
  notify: (message: string, tone?: "success" | "info" | "error") => void;
  currentUserEmail?: string | null;
}

interface UserDraft {
  plan: string;
  credits: string;
}

const PAGE_SIZE = 15;
const SUB_FILTERS = ["ALL", "PENDING", "ACTIVE", "REJECTED"] as const;
type SubFilter = (typeof SUB_FILTERS)[number];

function StatCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="glass-panel p-4 sm:p-5" style={{ background: "var(--app-card-solid)" }}>
      <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-ink-muted">{label}</p>
      <p className="mt-2 font-display text-2xl font-black tracking-tight text-ink-primary sm:text-3xl">{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-muted">{hint}</p>}
    </div>
  );
}

export function AdminPanel({ notify, currentUserEmail }: AdminPanelProps) {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [stats, setStats] = useState<AdminStats | null>(null);

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [usersPage, setUsersPage] = useState(1);
  const [usersTotalPages, setUsersTotalPages] = useState(1);
  const [usersTotal, setUsersTotal] = useState(0);
  const [userQuery, setUserQuery] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [drafts, setDrafts] = useState<Record<string, UserDraft>>({});
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [confirmDeleteUserId, setConfirmDeleteUserId] = useState<string | null>(null);

  const [subs, setSubs] = useState<SubscriptionRecord[]>([]);
  const [subFilter, setSubFilter] = useState<SubFilter>("ALL");
  const [subsPage, setSubsPage] = useState(1);
  const [subsTotalPages, setSubsTotalPages] = useState(1);
  const [busySubId, setBusySubId] = useState<string | null>(null);

  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newPlan, setNewPlan] = useState("FREE");
  const [creating, setCreating] = useState(false);

  const describeError = useCallback((cause: unknown, fallback: string) => {
    if (cause instanceof ApiError) {
      if (cause.status === 401) return "Admin access requires sign-in. Please sign in with an admin account.";
      if (cause.status === 403) return "This account does not have admin access.";
      return cause.message || fallback;
    }
    return fallback;
  }, []);

  const loadStats = useCallback(async () => {
    const result = await adminApi.stats();
    setStats(result);
    return result;
  }, []);

  const loadUsers = useCallback(async (page: number, q: string) => {
    const result = await adminApi.users({ q: q || undefined, page, limit: PAGE_SIZE });
    setUsers(result.data);
    setUsersPage(result.page);
    setUsersTotalPages(result.totalPages);
    setUsersTotal(result.total);
    setDrafts((current) => {
      const next = { ...current };
      for (const user of result.data) {
        if (!next[user.id]) next[user.id] = { plan: user.plan, credits: String(user.credits) };
      }
      return next;
    });
    return result;
  }, []);

  const loadSubs = useCallback(async (page: number, filter: SubFilter) => {
    const result = await adminApi.subscriptions({ status: filter, page, limit: PAGE_SIZE });
    setSubs(result.data);
    setSubsPage(result.page);
    setSubsTotalPages(result.totalPages);
    return result;
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      await Promise.all([loadStats(), loadUsers(1, appliedQuery), loadSubs(1, subFilter)]);
    } catch (cause) {
      setLoadError(describeError(cause, "Admin data unavailable."));
    } finally {
      setLoading(false);
    }
    // appliedQuery/subFilter are read for the initial load only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadStats, loadUsers, loadSubs, describeError]);

  useEffect(() => {
    // One-time initial load on mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadAll();
  }, [loadAll]);

  function replaceUser(updated: AdminUser) {
    setUsers((current) => current.map((user) => (user.id === updated.id ? { ...user, ...updated } : user)));
    setDrafts((current) => ({ ...current, [updated.id]: { plan: updated.plan, credits: String(updated.credits) } }));
  }

  async function handleUserSave(user: AdminUser) {
    const draft = drafts[user.id] ?? { plan: user.plan, credits: String(user.credits) };
    const credits = Number.parseInt(draft.credits, 10);
    if (Number.isNaN(credits) || credits < 0) {
      notify("Credits must be a non-negative number.", "error");
      return;
    }
    setBusyUserId(user.id);
    try {
      const updated = await adminApi.updateUser(user.id, { plan: draft.plan, credits });
      replaceUser(updated);
      notify(`Saved changes for ${user.email}.`, "success");
      void loadStats().catch(() => undefined);
    } catch (cause) {
      notify(describeError(cause, "Could not update user."), "error");
    } finally {
      setBusyUserId(null);
    }
  }

  async function handleUserFlag(user: AdminUser, patch: { isAdmin?: boolean; disabled?: boolean }) {
    setBusyUserId(user.id);
    try {
      const updated = await adminApi.updateUser(user.id, patch);
      replaceUser(updated);
      notify(patch.isAdmin !== undefined ? `${user.email} admin access ${patch.isAdmin ? "granted" : "removed"}.` : `${user.email} ${patch.disabled ? "disabled" : "enabled"}.`, "success");
      void loadStats().catch(() => undefined);
    } catch (cause) {
      notify(describeError(cause, "Could not update user."), "error");
    } finally {
      setBusyUserId(null);
    }
  }

  async function handleUserDelete(user: AdminUser) {
    setBusyUserId(user.id);
    try {
      await adminApi.deleteUser(user.id);
      setUsers((current) => current.filter((item) => item.id !== user.id));
      setConfirmDeleteUserId(null);
      setUsersTotal((current) => Math.max(0, current - 1));
      notify(`${user.email} deleted.`, "success");
      void loadStats().catch(() => undefined);
    } catch (cause) {
      notify(describeError(cause, "Could not delete user."), "error");
    } finally {
      setBusyUserId(null);
    }
  }

  async function handleCreateUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (creating) return;
    setCreating(true);
    try {
      const created = await adminApi.createUser({
        name: newName.trim() || undefined,
        email: newEmail.trim().toLowerCase(),
        password: newPassword,
        plan: newPlan,
      });
      notify(`User ${created.email} created on the ${created.plan} plan.`, "success");
      setNewName("");
      setNewEmail("");
      setNewPassword("");
      setNewPlan("FREE");
      await Promise.all([loadUsers(1, appliedQuery), loadStats()]);
    } catch (cause) {
      notify(describeError(cause, "Could not create user."), "error");
    } finally {
      setCreating(false);
    }
  }

  async function handleSubAction(sub: SubscriptionRecord, action: "approve" | "reject") {
    setBusySubId(sub.id);
    try {
      await adminApi.subscriptionAction(sub.id, action);
      notify(action === "approve" ? "Subscription approved and activated for 30 days." : "Subscription rejected.", "success");
      await Promise.all([loadSubs(subsPage, subFilter), loadStats()]);
    } catch (cause) {
      notify(describeError(cause, "Admin action failed."), "error");
    } finally {
      setBusySubId(null);
    }
  }

  async function searchUsers(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = userQuery.trim();
    setAppliedQuery(q);
    setLoading(true);
    try {
      await loadUsers(1, q);
    } catch (cause) {
      notify(describeError(cause, "User search failed."), "error");
    } finally {
      setLoading(false);
    }
  }

  if (loading && !stats) {
    return (
      <section aria-label="Admin dashboard" className="space-y-4">
        <div className="glass-panel h-40 animate-pulse p-6" aria-busy="true" aria-label="Loading admin dashboard">
          <div className="h-5 w-48 rounded bg-accent-soft" />
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <div className="h-20 rounded-xl bg-accent-soft" />
            <div className="h-20 rounded-xl bg-accent-soft" />
            <div className="h-20 rounded-xl bg-accent-soft" />
          </div>
        </div>
      </section>
    );
  }

  if (loadError) {
    return (
      <section aria-label="Admin dashboard">
        <div className="glass-panel p-6 sm:p-8" style={{ background: "var(--app-card-solid)" }}>
          <h2 className="font-display text-2xl font-black tracking-tight text-ink-primary">Admin Dashboard</h2>
          <p role="alert" className="mt-4 rounded-xl border border-rose-400/30 bg-rose-400/10 px-4 py-3 text-sm font-semibold text-rose-300">
            {loadError}
          </p>
          <button type="button" onClick={() => void loadAll()} className="btn-primary mt-5 !px-4 !py-2.5 text-sm">
            Retry
          </button>
        </div>
      </section>
    );
  }

  const verifiedPct = stats && stats.leads.total > 0 ? Math.round((stats.leads.verified / stats.leads.total) * 100) : 0;

  return (
    <section aria-label="Admin dashboard" className="animate-view-enter space-y-5">
      <div>
        <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-brand-orange">Admin</p>
        <h2 className="mt-2 font-display text-3xl font-black tracking-tight text-ink-primary">Admin Dashboard</h2>
        <p className="mt-2 max-w-2xl text-ink-secondary">
          Platform users, plans and subscription approvals. Changes save immediately to the database.
        </p>
      </div>

      {stats && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="Total users" value={String(stats.users.total)} hint={`${stats.users.new7d} new in 7 days`} />
          <StatCard label="Active subscriptions" value={String(stats.users.active)} hint={`${stats.users.admins} admins`} />
          <StatCard label="Total leads" value={String(stats.leads.total)} hint={`${stats.leads.saved} saved in CRM`} />
          <StatCard label="Verified leads" value={`${verifiedPct}%`} hint={`${stats.leads.verified} of ${stats.leads.total}`} />
          <StatCard label="Pending approvals" value={String(stats.subscriptions.pending)} hint="Awaiting review" />
          <StatCard label="Approved revenue" value={`৳${stats.subscriptions.revenueBdt.toLocaleString()}`} hint="Active subscriptions" />
          <StatCard label="New leads (7d)" value={String(stats.leads.new7d)} />
          <StatCard label="Disabled accounts" value={String(stats.users.disabled)} />
        </div>
      )}

      <form onSubmit={handleCreateUser} className="glass-panel p-5 sm:p-6" style={{ background: "var(--app-card-solid)" }}>
        <h3 className="font-display text-lg font-extrabold text-ink-primary">Create user</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label htmlFor="admin-new-name" className="field-label">Name</label>
            <input id="admin-new-name" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Full name" className="field-input" />
          </div>
          <div>
            <label htmlFor="admin-new-email" className="field-label">Email *</label>
            <input id="admin-new-email" type="email" required value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="user@company.com" className="field-input" />
          </div>
          <div>
            <label htmlFor="admin-new-password" className="field-label">Password *</label>
            <input id="admin-new-password" type="password" required minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="At least 8 characters" className="field-input" />
          </div>
          <div>
            <label htmlFor="admin-new-plan" className="field-label">Plan</label>
            <select id="admin-new-plan" value={newPlan} onChange={(e) => setNewPlan(e.target.value)} className="field-input">
              <option value="FREE">FREE</option>
              <option value="PRO">PRO</option>
              <option value="ENTERPRISE">ENTERPRISE</option>
            </select>
          </div>
          <div className="flex items-end">
            <button type="submit" disabled={creating} className="btn-primary w-full">
              {creating ? "Creating…" : "Create User"}
            </button>
          </div>
        </div>
      </form>

      <div className="glass-panel p-5 sm:p-6" style={{ background: "var(--app-card-solid)" }}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h3 className="font-display text-lg font-extrabold text-ink-primary">
            Users <span className="text-sm font-semibold text-ink-muted">({usersTotal})</span>
          </h3>
          <form onSubmit={searchUsers} className="flex gap-2">
            <label htmlFor="admin-user-search" className="sr-only">Search users</label>
            <input
              id="admin-user-search"
              value={userQuery}
              onChange={(e) => setUserQuery(e.target.value)}
              placeholder="Search email or name…"
              className="field-input !w-56 !py-2"
            />
            <button type="submit" className="btn-secondary !px-3.5 !py-2 text-sm">Search</button>
          </form>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead>
              <tr className="border-b text-xs uppercase tracking-wide text-ink-muted" style={{ borderColor: "var(--app-border)" }}>
                <th className="py-2.5 pr-3 font-extrabold">User</th>
                <th className="py-2.5 pr-3 font-extrabold">Plan</th>
                <th className="py-2.5 pr-3 font-extrabold">Status</th>
                <th className="py-2.5 pr-3 font-extrabold">Credits</th>
                <th className="py-2.5 pr-3 font-extrabold">Leads</th>
                <th className="py-2.5 pr-3 font-extrabold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => {
                const draft = drafts[user.id] ?? { plan: user.plan, credits: String(user.credits) };
                const isSelf = Boolean(currentUserEmail) && user.email.toLowerCase() === currentUserEmail?.toLowerCase();
                const busy = busyUserId === user.id;
                const confirming = confirmDeleteUserId === user.id;
                return (
                  <tr key={user.id} className="border-b align-top" style={{ borderColor: "var(--app-border)" }}>
                    <td className="py-3 pr-3">
                      <span className="font-bold text-ink-primary">{user.email}</span>
                      <span className="block text-xs text-ink-muted">
                        {user.name || "—"}{user.isAdmin ? " · Admin" : ""}{isSelf ? " · You" : ""}
                      </span>
                    </td>
                    <td className="py-3 pr-3">
                      <label className="sr-only" htmlFor={`plan-${user.id}`}>Plan for {user.email}</label>
                      <select
                        id={`plan-${user.id}`}
                        value={draft.plan}
                        onChange={(e) => setDrafts((c) => ({ ...c, [user.id]: { ...draft, plan: e.target.value } }))}
                        className="field-input !w-36 !py-1.5 text-sm"
                      >
                        <option value="FREE">FREE</option>
                        <option value="PRO">PRO</option>
                        <option value="ENTERPRISE">ENTERPRISE</option>
                      </select>
                    </td>
                    <td className="py-3 pr-3">
                      <span className="chip">{user.disabled ? "Disabled" : user.subStatus}</span>
                      {user.subExpiresAt && !user.disabled && (
                        <span className="block text-xs text-ink-muted">until {new Date(user.subExpiresAt).toLocaleDateString("en-GB")}</span>
                      )}
                    </td>
                    <td className="py-3 pr-3">
                      <label className="sr-only" htmlFor={`credits-${user.id}`}>Credits for {user.email}</label>
                      <input
                        id={`credits-${user.id}`}
                        type="number"
                        min={0}
                        value={draft.credits}
                        onChange={(e) => setDrafts((c) => ({ ...c, [user.id]: { ...draft, credits: e.target.value } }))}
                        className="field-input !w-24 !py-1.5 text-sm"
                      />
                    </td>
                    <td className="py-3 pr-3 font-semibold text-ink-secondary">{user._count?.leads ?? 0}</td>
                    <td className="py-3">
                      <div className="flex flex-wrap gap-1.5">
                        <button type="button" disabled={busy} onClick={() => void handleUserSave(user)} className="btn-primary !px-3 !py-1.5 text-xs">
                          {busy ? "…" : "Save"}
                        </button>
                        <button
                          type="button"
                          disabled={busy || isSelf}
                          title={isSelf ? "You cannot change your own admin access" : undefined}
                          onClick={() => void handleUserFlag(user, { isAdmin: !user.isAdmin })}
                          className="btn-secondary !px-3 !py-1.5 text-xs"
                        >
                          {user.isAdmin ? "Remove Admin" : "Make Admin"}
                        </button>
                        <button
                          type="button"
                          disabled={busy || isSelf}
                          title={isSelf ? "You cannot disable your own account" : undefined}
                          onClick={() => void handleUserFlag(user, { disabled: !user.disabled })}
                          className="btn-secondary !px-3 !py-1.5 text-xs"
                        >
                          {user.disabled ? "Enable" : "Disable"}
                        </button>
                        {confirming ? (
                          <>
                            <button type="button" disabled={busy} onClick={() => void handleUserDelete(user)} className="btn-primary !px-3 !py-1.5 text-xs">
                              Confirm Delete
                            </button>
                            <button type="button" onClick={() => setConfirmDeleteUserId(null)} className="btn-secondary !px-3 !py-1.5 text-xs">
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            disabled={busy || isSelf}
                            title={isSelf ? "You cannot delete your own account" : undefined}
                            onClick={() => setConfirmDeleteUserId(user.id)}
                            className="btn-secondary !px-3 !py-1.5 text-xs"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {users.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-ink-muted">No users match this search.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-center text-xs text-ink-muted lg:hidden">Scroll sideways to see all columns →</p>

        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="text-ink-muted">Page {usersPage} of {usersTotalPages}</span>
          <div className="flex gap-2">
            <button type="button" className="btn-secondary !px-3 !py-1.5 text-xs" disabled={usersPage <= 1 || busyUserId !== null} onClick={() => void loadUsers(usersPage - 1, appliedQuery).catch((c) => notify(describeError(c, "Could not load users."), "error"))}>
              Previous
            </button>
            <button type="button" className="btn-secondary !px-3 !py-1.5 text-xs" disabled={usersPage >= usersTotalPages || busyUserId !== null} onClick={() => void loadUsers(usersPage + 1, appliedQuery).catch((c) => notify(describeError(c, "Could not load users."), "error"))}>
              Next
            </button>
          </div>
        </div>
      </div>

      <div className="glass-panel p-5 sm:p-6" style={{ background: "var(--app-card-solid)" }}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-lg font-extrabold text-ink-primary">Subscriptions</h3>
          <div className="flex gap-1.5" role="group" aria-label="Filter subscriptions by status">
            {SUB_FILTERS.map((filter) => (
              <button
                key={filter}
                type="button"
                aria-pressed={subFilter === filter}
                onClick={() => {
                  setSubFilter(filter);
                  setSubsPage(1);
                  void loadSubs(1, filter).catch((c) => notify(describeError(c, "Could not load subscriptions."), "error"));
                }}
                className={`rounded-full px-3 py-1.5 text-xs font-extrabold transition ${subFilter === filter ? "bg-gradient-to-br from-accent to-violet-600 text-white" : "btn-secondary !px-3 !py-1.5"}`}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>

        <ul className="mt-4 space-y-2.5">
          {subs.map((sub) => (
            <li key={sub.id} className="flex flex-wrap items-center gap-3 rounded-xl border px-3.5 py-3 text-sm" style={{ borderColor: "var(--app-border)", background: "var(--app-elevated)" }}>
              <span className="min-w-0 flex-1 font-semibold text-ink-primary">
                {sub.user?.email ?? sub.userId}
                <span className="block text-xs font-medium text-ink-muted">
                  {sub.plan} · ৳{sub.amount} · {String(sub.paymentMethod).toUpperCase()} · {sub.transactionId}
                  {sub.user?.name ? ` · ${sub.user.name}` : ""}
                </span>
              </span>
              <span className="chip">{sub.status}</span>
              <span className="text-xs text-ink-muted">{sub.createdAt ? new Date(sub.createdAt).toLocaleDateString("en-GB") : "—"}</span>
              {sub.status === "PENDING" && (
                <>
                  <button type="button" disabled={busySubId === sub.id} onClick={() => void handleSubAction(sub, "approve")} className="btn-primary !px-3.5 !py-2 text-[13px]">
                    {busySubId === sub.id ? "Working…" : "Approve"}
                  </button>
                  <button type="button" disabled={busySubId === sub.id} onClick={() => void handleSubAction(sub, "reject")} className="btn-secondary !px-3.5 !py-2 text-[13px]">
                    Reject
                  </button>
                </>
              )}
            </li>
          ))}
          {subs.length === 0 && <li className="py-4 text-center text-sm text-ink-muted">No subscriptions in this filter.</li>}
        </ul>

        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="text-ink-muted">Page {subsPage} of {subsTotalPages}</span>
          <div className="flex gap-2">
            <button type="button" className="btn-secondary !px-3 !py-1.5 text-xs" disabled={subsPage <= 1 || busySubId !== null} onClick={() => void loadSubs(subsPage - 1, subFilter).catch((c) => notify(describeError(c, "Could not load subscriptions."), "error"))}>
              Previous
            </button>
            <button type="button" className="btn-secondary !px-3 !py-1.5 text-xs" disabled={subsPage >= subsTotalPages || busySubId !== null} onClick={() => void loadSubs(subsPage + 1, subFilter).catch((c) => notify(describeError(c, "Could not load subscriptions."), "error"))}>
              Next
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

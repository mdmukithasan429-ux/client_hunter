"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import { BrandMark } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";

const NovaChat = dynamic(
  () => import("@/components/nova-chat").then((mod) => mod.NovaChat),
  { ssr: false },
);

// Subscription checkout is only needed on its tab — load it lazily to keep
// the discovery bundle lean on first paint.
const AdminPanel = dynamic(
  () => import("@/components/admin-panel").then((mod) => mod.AdminPanel),
  {
    ssr: false,
    loading: () => <div className="glass-panel h-80 animate-pulse" aria-busy="true" aria-label="Loading admin dashboard" />,
  },
);

const SubscriptionPanel = dynamic(
  () => import("@/components/subscription-panel").then((mod) => mod.SubscriptionPanel),
  {
    ssr: false,
    loading: () => <div className="glass-panel h-80 animate-pulse" aria-busy="true" aria-label="Loading subscription" />,
  },
);
import {
  getApiBaseUrl,
  ApiError,
  authApi,
  clearSessionHint,
  fetchLeads,
  hasSessionHint,
  leadsApi,
  scanLeads,
} from "@/lib/api";
import type { LeadInput } from "@/lib/api";
import {
  avatarColor,
  initials,
  leadScore,
  leadTags,
  normalizeStage,
  searchLead,
  profileUrl,
  shortCompany,
  stageLabel,
  toCsv,
  verificationLabel,
} from "@/lib/lead-utils";
import { sampleLeads } from "@/lib/sample-leads";
import type { AuthUser, DashboardTab, Lead, PipelineStage } from "@/lib/types";

type ViewMode = "grid" | "table";
type ToastTone = "success" | "info" | "error";
type PitchChannel = "email" | "linkedin" | "sms";

interface Toast {
  id: number;
  message: string;
  tone: ToastTone;
}

const TABS: Array<{ id: DashboardTab; label: string; badgeId?: string }> = [
  { id: "discovery", label: "Discovery" },
  { id: "pipeline", label: "Pipeline", badgeId: "saved" },
  { id: "analytics", label: "Market Insights" },
  { id: "subscription", label: "Subscription" },
];

const PRESETS = [
  { id: "all", label: "All Prospects" },
  { id: "high-intent", label: "High Intent / Funding" },
  { id: "founders", label: "SaaS & AI Founders" },
  { id: "ecommerce", label: "E-Commerce CMOs" },
  { id: "hiring", label: "Fast Hiring Spree" },
  { id: "phone", label: "Direct Phone + 98%+" },
  { id: "linkedin", label: "LinkedIn Only" },
  { id: "verified", label: "Verified Email" },
] as const;

const PLATFORMS = ["LinkedIn", "Twitter / X", "Upwork", "Apollo", "Crunchbase", "Instagram", "Product Hunt / GitHub", "Custom Domain"];
const INDUSTRIES = ["SaaS", "AI & ML", "Fintech", "E-Commerce", "Cybersecurity", "B2B SaaS", "Digital Agency"];

function isDashboardTab(value: string | null): value is DashboardTab {
  return value === "discovery" || value === "pipeline" || value === "analytics" || value === "subscription" || value === "admin";
}

function matchesPreset(lead: Lead, preset: string): boolean {
  const score = leadScore(lead);
  const title = `${lead.jobTitle ?? ""} ${lead.seniority ?? ""}`.toLowerCase();
  const category = String(lead.intentCategory ?? "").toLowerCase();
  const industry = String(lead.industry ?? "").toLowerCase();
  const platform = String(lead.sourcePlatform ?? "").toLowerCase();
  switch (preset) {
    case "high-intent":
      return score >= 90 || category.includes("fund") || category.includes("hiring");
    case "founders":
      return /founder|ceo|chief/.test(title) || /saas|ai/.test(industry);
    case "ecommerce":
      return industry.includes("e-commerce") || industry.includes("ecommerce") || /cmo|marketing/.test(title);
    case "hiring":
      return category.includes("hiring") || String(lead.intentSignal ?? "").toLowerCase().includes("hiring");
    case "phone":
      return Boolean(lead.phone) && score >= 90;
    case "linkedin":
      return platform.includes("linkedin");
    case "verified":
      return String(lead.verificationStatus ?? "").toUpperCase() === "VERIFIED";
    default:
      return true;
  }
}

function platformMatches(platform: string | null | undefined, selected: string): boolean {
  const value = String(platform ?? "").toLowerCase();
  if (selected === "LinkedIn") return value.includes("linkedin");
  if (selected === "Twitter / X") return value.includes("twitter") || value.includes("x");
  if (selected === "Apollo") return value.includes("apollo");
  if (selected === "Custom Domain") return value.includes("web") || value.includes("domain") || value.includes("custom");
  return value.includes(selected.toLowerCase());
}

function buildPitch(lead: Lead, channel: PitchChannel, offering: string): string {
  const firstName = lead.name.split(/\s+/)[0] || lead.name;
  const company = lead.company;
  const pain = lead.intentSignal?.trim() || `scaling ${company}'s growth motion`;
  const offer = offering.trim() || "verified, intent-scored B2B leads delivered in real time";

  if (channel === "linkedin") {
    return `Hi ${firstName} — I noticed ${company} is showing strong intent signals right now. Open to a short exchange on how teams use ${offer} without burning domains on bad data?`;
  }
  if (channel === "sms") {
    return `Hi ${firstName}, this is ClientHunter AI. We help ${company} reach verified decision-makers faster. Worth a 10-min look this week?`;
  }
  return `Subject: Quick idea for ${company}\n\nHi ${firstName},\n\nWe noticed ${company} is showing strong buying signals — ${pain} Teams in your space usually value ${offer}, especially with triple-layer email verification before anything hits the CRM.\n\nWorth a brief call Thursday to compare notes?\n\nBest regards`;
}

function download(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function SectionTitle({ children, hint }: { children: ReactNode; hint?: string }) {
  return (
    <div className="mb-4">
      <h2 className="font-display text-xl font-extrabold tracking-tight text-ink-primary">{children}</h2>
      {hint && <p className="mt-1 text-sm text-ink-muted">{hint}</p>}
    </div>
  );
}

function BarRow({ label, value, max, color = "#6366F1" }: { label: string; value: number; max: number; color?: string }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
        <span className="truncate font-semibold text-ink-secondary">{label}</span>
        <span className="font-bold text-ink-primary">{value}</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full" style={{ background: "var(--app-card)" }}>
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${pct}%`, background: color }}
        />
      </div>
    </div>
  );
}

export function DashboardClient({
  initialLeads,
  initialSource = "sample",
}: {
  initialLeads?: Lead[];
  initialSource?: "api" | "sample";
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = searchParams?.get("tab") ?? null;
  const [activeTab, setActiveTab] = useState<DashboardTab>(isDashboardTab(initialTab) ? initialTab : "discovery");

  const [user, setUser] = useState<AuthUser | null>(null);
  const [leads, setLeads] = useState<Lead[]>(initialLeads ?? sampleLeads);
  const [source, setSource] = useState<"sample" | "api">(initialSource);
  const [loading, setLoading] = useState(initialSource !== "api");
  const [query, setQuery] = useState("");
  const [preset, setPreset] = useState<string>("all");
  const [sort, setSort] = useState("score");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [visibleCount, setVisibleCount] = useState(24);
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([]);
  const [selectedIndustries, setSelectedIndustries] = useState<string[]>([]);
  const [selectedVerifications, setSelectedVerifications] = useState<string[]>([]);
  const [phoneOnly, setPhoneOnly] = useState(false);

  const [savedIds, setSavedIds] = useState<Set<string>>(
    () => new Set((initialLeads ?? []).filter((lead) => lead.saved).map((lead) => lead.id)),
  );
  const [stageOverrides, setStageOverrides] = useState<Record<string, PipelineStage>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [hydrated, setHydrated] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [drawerLeadId, setDrawerLeadId] = useState<string | null>(null);
  const [pitchLeadId, setPitchLeadId] = useState<string | null>(null);
  const [pitchChannel, setPitchChannel] = useState<PitchChannel>("email");
  const [offering, setOffering] = useState("");
  const [showAddLead, setShowAddLead] = useState(false);
  const [addingLead, setAddingLead] = useState(false);
  const [editingLead, setEditingLead] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [savingNoteId, setSavingNoteId] = useState<string | null>(null);
  const [confirmDeleteLead, setConfirmDeleteLead] = useState(false);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [editFields, setEditFields] = useState<LeadInput & { name: string; company: string }>({ name: "", company: "" });
  const [showIntegrations, setShowIntegrations] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [dragLeadId, setDragLeadId] = useState<string | null>(null);

  const [scanPlatform, setScanPlatform] = useState("linkedin");
  const [scanQuery, setScanQuery] = useState("");
  const [scanning, setScanning] = useState(false);
  const [scanMessage, setScanMessage] = useState("");
  const [scanProgress, setScanProgress] = useState<{ pct: number; stage: string } | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);

  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastTimer = useRef<number | null>(null);

  const notify = useCallback((message: string, tone: ToastTone = "success") => {
    const id = Date.now() + Math.random();
    setToasts((current) => [...current.slice(-3), { id, message, tone }]);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToasts([]), 3600);
  }, []);

  function unionDbSaved(list: Lead[]) {
    const fromDb = list.filter((lead) => lead.saved).map((lead) => lead.id);
    if (fromDb.length === 0) return;
    setSavedIds((current) => {
      const next = new Set(current);
      let changed = false;
      for (const id of fromDb) {
        if (!next.has(id)) {
          next.add(id);
          changed = true;
        }
      }
      return changed ? next : current;
    });
  }

  useEffect(() => {
    // SSR already delivered live API data — skip the duplicate client fetch.
    if (initialSource === "api") return; // SSR saved flags seeded in useState above
    let cancelled = false;
    void (async () => {
      try {
        const result = await fetchLeads(100);
        if (!cancelled && result.leads.length > 0) {
          setLeads(result.leads);
          setSource("api");
          unionDbSaved(result.leads);
        }
      } catch {
        if (!cancelled) {
          setLeads(sampleLeads);
          setSource("sample");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [initialSource]);

  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem("leadpulse_saved_ids") ?? "[]") as string[];
      /* One-time hydration from browser storage (external system) */
      /* eslint-disable react-hooks/set-state-in-effect */
      setSavedIds((current) => new Set([...current, ...saved]));
      setStageOverrides(
        JSON.parse(window.localStorage.getItem("leadpulse_stages") ?? "{}") as Record<string, PipelineStage>,
      );
      setNotes(JSON.parse(window.localStorage.getItem("leadpulse_notes") ?? "{}") as Record<string, string>);
      setHydrated(true);
      /* eslint-enable react-hooks/set-state-in-effect */
    } catch {
      // Corrupt local state should never break the dashboard.
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem("leadpulse_saved_ids", JSON.stringify(Array.from(savedIds)));
    window.localStorage.setItem("leadpulse_stages", JSON.stringify(stageOverrides));
    window.localStorage.setItem("leadpulse_notes", JSON.stringify(notes));
  }, [hydrated, savedIds, stageOverrides, notes]);

  useEffect(() => {
    if (!hasSessionHint()) return;
    let cancelled = false;
    authApi
      .me()
      .then(async (me) => {
        if (cancelled) return;
        setUser(me);
        try {
          const result = await fetchLeads(100);
          if (!cancelled) {
            setLeads(result.leads.length > 0 ? result.leads : sampleLeads);
            setSource(result.leads.length > 0 ? "api" : "sample");
            if (result.leads.length > 0) unionDbSaved(result.leads);
          }
        } catch {
          // Keep existing leads if scoped refresh fails.
        }
      })
      .catch((cause) => {
        if (cause instanceof ApiError && cause.status === 401) clearSessionHint();
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(
    () => () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    },
    [],
  );

  function handleTab(tab: DashboardTab) {
    if (tab === "admin" && !user?.isAdmin) {
      notify("The Admin tab is only available to administrators.", "info");
      return;
    }
    if (tab === activeTab) return;
    setActiveTab(tab);
    router.replace(`/dashboard?tab=${tab}`, { scroll: false });
  }

  function effectiveStage(lead: Lead): PipelineStage {
    return stageOverrides[lead.id] ?? normalizeStage(lead);
  }

  const filtered = useMemo(() => {
    const result = leads.filter((lead) => {
      if (!searchLead(lead, query)) return false;
      if (!matchesPreset(lead, preset)) return false;
      if (selectedPlatforms.length && !selectedPlatforms.some((p) => platformMatches(lead.sourcePlatform, p))) return false;
      if (selectedIndustries.length && !selectedIndustries.includes(lead.industry ?? "")) return false;
      if (
        selectedVerifications.length &&
        !selectedVerifications.includes(String(lead.verificationStatus ?? "UNVERIFIED").toUpperCase())
      ) {
        return false;
      }
      if (phoneOnly && !lead.phone) return false;
      return true;
    });

    const sorted = [...result];
    if (sort === "score") sorted.sort((a, b) => leadScore(b) - leadScore(a));
    if (sort === "name") sorted.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "recent") {
      sorted.sort((a, b) => String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? "")));
    }
    return sorted;
  }, [leads, query, preset, selectedPlatforms, selectedIndustries, selectedVerifications, phoneOnly, sort]);

  // Reset pagination whenever the filter set changes (render-phase adjustment).
  const filterKey = [query, preset, sort, phoneOnly, ...selectedPlatforms, ...selectedIndustries, ...selectedVerifications].join("|");
  const [prevFilterKey, setPrevFilterKey] = useState(filterKey);
  if (prevFilterKey !== filterKey) {
    setPrevFilterKey(filterKey);
    setVisibleCount(24);
  }

  const [prevDrawerLeadId, setPrevDrawerLeadId] = useState<string | null>(null);
  if (prevDrawerLeadId !== drawerLeadId) {
    setPrevDrawerLeadId(drawerLeadId);
    setEditingLead(false);
    setConfirmDeleteLead(false);
  }

  // Press "/" anywhere (outside form fields) to jump to lead search.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName ?? "";
      if (event.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(tag)) {
        event.preventDefault();
        document.getElementById("lead-search")?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const platformCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const lead of leads) {
      for (const platform of PLATFORMS) {
        if (platformMatches(lead.sourcePlatform, platform)) counts.set(platform, (counts.get(platform) ?? 0) + 1);
      }
    }
    return counts;
  }, [leads]);

  const industryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const lead of leads) {
      const industry = lead.industry || "Unknown";
      counts.set(industry, (counts.get(industry) ?? 0) + 1);
    }
    return counts;
  }, [leads]);

  const analytics = useMemo(() => {
    const total = leads.length;
    const highIntent = leads.filter((lead) => leadScore(lead) >= 90).length;
    const verified = leads.filter((lead) => String(lead.verificationStatus ?? "").toUpperCase() === "VERIFIED").length;
    const avgScore = total ? Math.round(leads.reduce((sum, lead) => sum + leadScore(lead), 0) / total) : 0;
    const by = (key: (lead: Lead) => string) => {
      const map = new Map<string, number>();
      for (const lead of leads) map.set(key(lead), (map.get(key(lead)) ?? 0) + 1);
      return [...map.entries()].sort((a, b) => b[1] - a[1]);
    };
    return {
      total,
      highIntent,
      verifiedPct: total ? Math.round((verified / total) * 100) : 0,
      avgScore,
      industries: by((lead) => lead.industry || "Unknown"),
      intents: by((lead) => lead.intentCategory || "discovered"),
      platforms: by((lead) => lead.sourcePlatform || "Web"),
      stages: (["discovered", "qualified", "contacted", "won"] as PipelineStage[]).map((stage) => ({
        stage,
        count: leads.filter((lead) => effectiveStage(lead) === stage).length,
      })),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leads, stageOverrides]);

  // Deep-linked ?tab=admin for non-admins falls back to Discovery at render time.
  const visibleTab: DashboardTab = activeTab === "admin" && user && !user.isAdmin ? "discovery" : activeTab;

  // Keep the active tab visible in the horizontally scrollable tab bar (mobile).
  useEffect(() => {
    document
      .querySelector(`[aria-controls="view-${visibleTab}"]`)
      ?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [visibleTab, user?.isAdmin]);

  const savedCount = savedIds.size;
  const activeFilterCount =
    selectedPlatforms.length +
    selectedIndustries.length +
    selectedVerifications.length +
    (phoneOnly ? 1 : 0) +
    (preset !== "all" ? 1 : 0);
  const drawerLead = drawerLeadId ? leads.find((lead) => lead.id === drawerLeadId) ?? null : null;
  const pitchLead = pitchLeadId ? leads.find((lead) => lead.id === pitchLeadId) ?? null : null;
  const pitchText = pitchLead ? buildPitch(pitchLead, pitchChannel, offering) : "";

  function toggleInList(list: string[], value: string, setter: (next: string[]) => void) {
    setter(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  }

  function isDbLead(lead: Lead): boolean {
    return (
      source === "api" &&
      typeof lead.id === "string" &&
      lead.id.length > 0 &&
      !lead.id.startsWith("sample-") &&
      !lead.id.startsWith("local_")
    );
  }

  function patchLeadLocal(id: string, patch: Partial<Lead>) {
    setLeads((current) => current.map((lead) => (lead.id === id ? { ...lead, ...patch } : lead)));
  }

  function toggleSaved(id: string) {
    const lead = leads.find((item) => item.id === id);
    const nextSaved = !savedIds.has(id);
    setSavedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    if (lead) patchLeadLocal(id, { saved: nextSaved });
    if (lead && isDbLead(lead)) {
      void leadsApi.update(id, { saved: nextSaved }).catch(() => {
        setSavedIds((current) => {
          const next = new Set(current);
          if (nextSaved) next.delete(id);
          else next.add(id);
          return next;
        });
        patchLeadLocal(id, { saved: !nextSaved });
        notify("Could not save to the server — reverted.", "error");
      });
    }
  }

  function setStage(id: string, stage: PipelineStage) {
    const lead = leads.find((item) => item.id === id);
    const prevStage = lead ? effectiveStage(lead) : stage;
    setStageOverrides((current) => ({ ...current, [id]: stage }));
    if (lead) patchLeadLocal(id, { pipelineStage: stage });
    notify(`Lead moved to ${stageLabel(stage)}.`, "success");
    if (lead && isDbLead(lead)) {
      void leadsApi.update(id, { pipelineStage: stage }).catch(() => {
        setStageOverrides((current) => ({ ...current, [id]: prevStage }));
        patchLeadLocal(id, { pipelineStage: prevStage });
        notify("Stage change could not be saved — reverted.", "error");
      });
    }
  }

  async function saveLeadNote(lead: Lead) {
    const value = notes[lead.id] ?? "";
    patchLeadLocal(lead.id, { notes: value });
    if (!isDbLead(lead)) {
      notify("Note kept in this browser for sample/local leads.", "info");
      return;
    }
    setSavingNoteId(lead.id);
    try {
      await leadsApi.update(lead.id, { notes: value });
      notify("Note saved to CRM.", "success");
    } catch {
      notify("Could not save note to the server.", "error");
    } finally {
      setSavingNoteId(null);
    }
  }

  function startEdit(lead: Lead) {
    setEditFields({
      name: lead.name,
      jobTitle: lead.jobTitle ?? "",
      company: lead.company,
      email: lead.email ?? "",
      phone: lead.phone ?? "",
      location: lead.location ?? "",
      industry: lead.industry ?? "",
      companySize: lead.companySize ?? "",
      domain: lead.domain ?? "",
      linkedinUrl: lead.linkedinUrl ?? "",
      sourcePlatform: lead.sourcePlatform ?? "",
      intentSignal: lead.intentSignal ?? "",
    });
    setConfirmDeleteLead(false);
    setEditingLead(true);
  }

  async function saveEdit(lead: Lead) {
    const snapshot: Lead = { ...lead };
    const patch: Partial<Lead> = {
      name: editFields.name.trim(),
      jobTitle: editFields.jobTitle?.trim() || null,
      company: editFields.company.trim(),
      email: editFields.email?.trim() || null,
      phone: editFields.phone?.trim() || null,
      location: editFields.location?.trim() || null,
      industry: editFields.industry?.trim() || null,
      companySize: editFields.companySize?.trim() || null,
      domain: editFields.domain?.trim() || null,
      linkedinUrl: editFields.linkedinUrl?.trim() || null,
      sourcePlatform: editFields.sourcePlatform?.trim() || null,
      intentSignal: editFields.intentSignal?.trim() || null,
    };
    if (!patch.name || !patch.company) {
      notify("Name and company are required.", "error");
      return;
    }
    patchLeadLocal(lead.id, patch);
    if (!isDbLead(lead)) {
      setEditingLead(false);
      notify("Changes kept in this browser for sample/local leads.", "info");
      return;
    }
    setSavingEdit(true);
    try {
      const updated = await leadsApi.update(lead.id, {
        name: patch.name,
        jobTitle: patch.jobTitle ?? undefined,
        company: patch.company,
        email: patch.email ?? undefined,
        phone: patch.phone ?? undefined,
        location: patch.location ?? undefined,
        industry: patch.industry ?? undefined,
        companySize: patch.companySize ?? undefined,
        domain: patch.domain ?? undefined,
        linkedinUrl: patch.linkedinUrl ?? undefined,
        sourcePlatform: patch.sourcePlatform ?? undefined,
        intentSignal: patch.intentSignal ?? undefined,
      });
      patchLeadLocal(lead.id, updated);
      setEditingLead(false);
      notify("Lead updated in CRM.", "success");
    } catch {
      patchLeadLocal(lead.id, snapshot);
      notify("Could not save lead changes — reverted.", "error");
    } finally {
      setSavingEdit(false);
    }
  }

  async function deleteLead(lead: Lead) {
    const snapshot = leads;
    setLeads((current) => current.filter((item) => item.id !== lead.id));
    setSelectedIds((current) => {
      const next = new Set(current);
      next.delete(lead.id);
      return next;
    });
    setSavedIds((current) => {
      const next = new Set(current);
      next.delete(lead.id);
      return next;
    });
    setDrawerLeadId(null);
    setConfirmDeleteLead(false);
    if (!isDbLead(lead)) {
      notify(`${lead.name} removed.`, "success");
      return;
    }
    try {
      await leadsApi.remove(lead.id);
      notify(`${lead.name} deleted from CRM.`, "success");
    } catch {
      setLeads(snapshot);
      notify("Delete failed — lead restored.", "error");
    }
  }

  function toggleSelected(id: string) {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function runScan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (scanning) return;
    setScanning(true);
    setScanMessage("Scanning multi-platform sources…");
    setScanProgress({ pct: 5, stage: "Connecting to live sources…" });
    try {
      const source = new EventSource(`${getApiBaseUrl()}/leads/stream`, { withCredentials: true });
      eventSourceRef.current = source;
      source.addEventListener("progress", (event) => {
        try {
          const data = JSON.parse((event as MessageEvent).data) as { pct?: number; stage?: string };
          if (typeof data.pct === "number") setScanProgress({ pct: data.pct, stage: data.stage ?? "Scanning…" });
        } catch { /* keep last progress */ }
      });
      source.addEventListener("done", () => {
        setScanProgress({ pct: 100, stage: "Scan complete!" });
        source.close();
      });
      source.onerror = () => source.close();
      const userId = user?.id ?? user?.email ?? "client@company.com";
      const found = await scanLeads({
        userId,
        query: scanQuery,
        platform: scanPlatform,
        maxResults: 25,
        excludeUrls: leads.map((lead) => lead.linkedinUrl ?? "").filter(Boolean),
      });
      if (found.length > 0) {
        setLeads((current) => {
          const keys = new Set(current.map((lead) => `${lead.email ?? lead.name}-${lead.company}`.toLowerCase()));
          const fresh = found.filter(
            (lead) => !keys.has(`${lead.email ?? lead.name}-${lead.company}`.toLowerCase()),
          );
          return [...fresh, ...current];
        });
        setSource("api");
      }
      setScanMessage(
        found.length > 0
          ? `Scan complete — ${found.length} verified lead${found.length === 1 ? "" : "s"} discovered.`
          : "Scan complete — no new leads matched right now. Try a broader keyword.",
      );
      notify(found.length ? `${found.length} new leads discovered.` : "Scan finished with no new leads.", "info");
    } catch (cause) {
      setScanMessage(cause instanceof Error ? cause.message : "Scan failed. Check the API and try again.");
      notify("Scan failed. Showing current workspace leads.", "error");
    } finally {
      eventSourceRef.current?.close();
      eventSourceRef.current = null;
      setScanning(false);
      window.setTimeout(() => setScanProgress(null), 1200);
    }
  }

  async function saveSelected() {
    const ids = [...selectedIds];
    setSavedIds((current) => new Set([...current, ...ids]));
    setLeads((current) => current.map((lead) => (ids.includes(lead.id) ? { ...lead, saved: true } : lead)));
    const dbIds = ids.filter((id) => {
      const lead = leads.find((item) => item.id === id);
      return Boolean(lead && isDbLead(lead));
    });
    if (dbIds.length > 0) {
      try {
        const result = await leadsApi.bulk(dbIds, "save");
        notify(`${result.count} selected lead(s) saved to CRM.`, "success");
      } catch {
        notify("Selected leads saved in this browser; server save failed.", "error");
      }
    } else {
      notify(`${ids.length} lead(s) saved in this browser.`, "success");
    }
  }

  async function deleteSelected() {
    const ids = [...selectedIds];
    const snapshot = leads;
    setLeads((current) => current.filter((lead) => !ids.includes(lead.id)));
    setSelectedIds(new Set());
    setSavedIds((current) => {
      const next = new Set(current);
      ids.forEach((id) => next.delete(id));
      return next;
    });
    setConfirmBulkDelete(false);
    const dbIds = ids.filter((id) => {
      const lead = snapshot.find((item) => item.id === id);
      return Boolean(lead && isDbLead(lead));
    });
    if (dbIds.length > 0) {
      try {
        const result = await leadsApi.bulk(dbIds, "delete");
        notify(`${result.count} lead(s) deleted from CRM.`, "success");
        return;
      } catch {
        setLeads(snapshot);
        notify("Bulk delete failed — leads restored.", "error");
        return;
      }
    }
    notify(`${ids.length} lead(s) removed.`, "success");
  }

  function exportCrmJson(syncLeads: Lead[], label: string) {
    download(
      `leadpulse-crm-${Date.now()}.json`,
      JSON.stringify({ provider: "generic-crm", exportedAt: new Date().toISOString(), leads: syncLeads }, null, 2),
      "application/json",
    );
    notify(`CRM JSON exported (${syncLeads.length} lead(s), ${label}). Import this file into your CRM.`, "success");
  }

  function exportFiltered() {
    download("leadpulse-leads.csv", toCsv(filtered), "text/csv;charset=utf-8");
    notify(`Exported ${filtered.length} leads to CSV.`, "success");
  }

  async function logout() {
    await authApi.logout().catch(() => clearSessionHint());
    setUser(null);
    notify("Signed out of this workspace.", "info");
  }

  async function handleAddLead(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (addingLead) return;
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const title = String(form.get("title") ?? "").trim();
    const company = String(form.get("company") ?? "").trim();
    if (!name || !title || !company) return;
    const email = String(form.get("email") ?? "").trim();
    const payload: LeadInput = {
      name,
      jobTitle: title,
      company,
      email: email || undefined,
      phone: String(form.get("phone") ?? "").trim() || undefined,
      industry: String(form.get("industry") ?? "B2B") || undefined,
      companySize: String(form.get("size") ?? "") || undefined,
      sourcePlatform: String(form.get("platform") ?? "Custom Domain") || "Custom Domain",
      intentSignal: String(form.get("intent") ?? "").trim() || undefined,
      linkedinUrl: String(form.get("linkedin") ?? "").trim() || undefined,
      pipelineStage: "discovered",
    };

    setAddingLead(true);
    try {
      if (user) {
        try {
          const created = await leadsApi.create(payload);
          setLeads((current) => [created, ...current]);
          setSource("api");
          setShowAddLead(false);
          event.currentTarget.reset();
          notify(`${created.name} added to CRM (unverified — verification runs in the scan pipeline).`, "success");
          return;
        } catch {
          // Fall through to the local fallback below with an honest notice.
        }
      }
      const lead: Lead = {
        id: `local_${Date.now()}`,
        ...payload,
        email: payload.email ?? null,
        phone: payload.phone ?? null,
        industry: payload.industry ?? null,
        companySize: payload.companySize ?? null,
        intentSignal: payload.intentSignal ?? null,
        linkedinUrl: payload.linkedinUrl ?? null,
        verificationStatus: "UNVERIFIED",
        pipelineStage: "discovered",
        createdAt: new Date().toISOString(),
      };
      setLeads((current) => [lead, ...current]);
      setShowAddLead(false);
      event.currentTarget.reset();
      notify(
        user
          ? "Server save failed — prospect kept in this browser only."
          : "Sign in to save prospects to the CRM database; kept in this browser for now.",
        "info",
      );
    } finally {
      setAddingLead(false);
    }
  }

  const filterGroup = (
    title: string,
    options: Array<{ label: string; count: number; checked: boolean; onToggle: () => void }>,
  ) => (
    <fieldset>
      <legend className="text-xs font-extrabold uppercase tracking-[0.12em] text-ink-muted">{title}</legend>
      <ul className="mt-3 space-y-2">
        {options.map((option) => (
          <li key={option.label}>
            <label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-1 py-1 text-sm text-ink-secondary transition hover:text-ink-primary">
              <input
                type="checkbox"
                checked={option.checked}
                onChange={option.onToggle}
                className="h-4 w-4 shrink-0 accent-indigo-500"
              />
              <span className="min-w-0 flex-1 truncate">{option.label}</span>
              <span className="text-xs font-bold text-ink-muted">{option.count}</span>
            </label>
          </li>
        ))}
      </ul>
    </fieldset>
  );

  return (
    <div className="min-h-screen">
      <header
        className="sticky top-0 z-40 border-b backdrop-blur-xl"
        style={{
          background: "color-mix(in srgb, var(--app-bg) 85%, transparent)",
          borderColor: "var(--app-border)",
        }}
      >
        <div className="dash-container flex flex-wrap items-center gap-x-4 gap-y-3 py-2.5">
          <Link href="/" aria-label="ClientHunter AI home" className="shrink-0 rounded-lg">
            <BrandMark />
          </Link>

          <div className="hidden items-center gap-2 rounded-full border px-4 py-2 text-[13px] 2xl:flex" style={{ borderColor: "var(--app-border)", background: "var(--app-card)" }} aria-label="Live workspace statistics">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
            </span>
            <span className="text-ink-muted">Live Radar: <strong className="text-ink-primary">Active</strong></span>
            <span className="text-ink-muted">Verified: <strong className="text-ink-primary">24.8M</strong></span>
            <span className="text-ink-muted">Deliverability: <strong className="text-emerald-400">99.4%</strong></span>
          </div>

          <nav aria-label="Dashboard" className="order-3 w-full min-w-0 xl:order-none xl:w-auto" role="tablist">
            <div className="no-scrollbar flex gap-1 overflow-x-auto rounded-2xl border p-1" style={{ borderColor: "var(--app-border)", background: "var(--app-card)" }}>
              {(user?.isAdmin ? [...TABS, { id: "admin" as DashboardTab, label: "Admin" }] : TABS).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={visibleTab === tab.id}
                  aria-controls={`view-${tab.id}`}
                  onClick={() => handleTab(tab.id)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-[13px] font-bold transition sm:px-4 sm:py-2.5 sm:text-sm ${
                    visibleTab === tab.id
                      ? "bg-gradient-to-br from-accent to-violet-600 text-white shadow-glow"
                      : "text-ink-secondary hover:text-ink-primary"
                  }`}
                >
                  {tab.label}
                  {tab.badgeId === "saved" && savedCount > 0 && (
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${activeTab === tab.id ? "bg-white/25 text-white" : "bg-accent-soft text-accent"}`}>
                      {savedCount}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </nav>

          <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-2">
            <ThemeToggle />
            {user ? (
              <span className="chip !border-emerald-400/30 !bg-emerald-400/10">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                <span className="max-w-[120px] truncate text-emerald-500 sm:max-w-[170px]">{user.email}</span>
                <button type="button" onClick={logout} className="ml-1 font-bold underline-offset-2 hover:underline">
                  Logout
                </button>
              </span>
            ) : (
              <>
                <Link href="/signin" className="btn-secondary !px-3 !py-2 text-[12px] sm:!px-4 sm:!py-2.5 sm:text-[13px]">
                  Sign In
                </Link>
                <Link href="/signup" className="btn-secondary !px-3 !py-2 text-[12px] sm:!px-4 sm:!py-2.5 sm:text-[13px]">
                  Sign Up
                </Link>
              </>
            )}
            <button type="button" onClick={() => setShowIntegrations(true)} className="btn-secondary inline-flex !px-3 !py-2 text-[12px] sm:!px-4 sm:!py-2.5 sm:text-[13px]">
              Integrations
            </button>
            <button type="button" onClick={() => setShowAddLead(true)} className="btn-secondary inline-flex !px-3 !py-2 text-[12px] sm:!px-4 sm:!py-2.5 sm:text-[13px]">
              + Add Prospect
            </button>
            <button
              type="button"
              onClick={() => {
                handleTab("discovery");
                document.getElementById("scan-panel")?.scrollIntoView({ behavior: "smooth", block: "center" });
              }}
              className="btn-primary !px-3 !py-2 text-[12px] sm:!px-4 sm:!py-2.5 sm:text-[13px]"
            >
              Scan New Leads
            </button>
          </div>
        </div>
      </header>

      <main id="main-content" className="dash-container py-5 sm:py-6">
        <h1 className="sr-only">ClientHunter AI Dashboard</h1>
        <div key={activeTab} className="animate-view-enter">
          {visibleTab === "discovery" && (
            <section id="view-discovery" role="tabpanel" aria-labelledby="discovery-heading" className="space-y-4">
              <form id="scan-panel" onSubmit={runScan} className="glass-panel scroll-mt-28 p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 id="discovery-heading" className="font-display text-lg font-extrabold text-ink-primary">
                      Multi-Platform Scraper Engine
                    </h2>
                    <p className="mt-1 text-sm text-ink-muted">LinkedIn, Twitter/X, Upwork, Apollo, Custom Domain</p>
                  </div>
                  <span className="chip">{source === "api" ? "Live API data" : "Sample workspace data"}</span>
                </div>
                <div className="mt-5 grid gap-3 md:grid-cols-[220px_1fr_auto]">
                  <div>
                    <label htmlFor="scan-platform" className="field-label">Platform</label>
                    <select id="scan-platform" value={scanPlatform} onChange={(event) => setScanPlatform(event.target.value)} className="field-input">
                      <option value="linkedin">LinkedIn / Sales Navigator</option>
                      <option value="twitter">Twitter / X Profiles</option>
                      <option value="upwork">Upwork Clients</option>
                      <option value="apollo">Apollo B2B</option>
                      <option value="custom">Custom Domain</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="scan-query" className="field-label">Keywords / Title / Domain</label>
                    <input
                      id="scan-query"
                      value={scanQuery}
                      onChange={(event) => setScanQuery(event.target.value)}
                      placeholder='e.g. "VP Sales" OR "SaaS CTO"'
                      className="field-input"
                    />
                  </div>
                  <div className="flex items-end">
                    <button type="submit" disabled={scanning} className="btn-primary w-full whitespace-nowrap md:w-auto">
                      {scanning ? "Scanning…" : "Run Targeted Scan"}
                    </button>
                  </div>
                </div>
                {scanMessage && <p role="status" className="mt-4 text-sm font-semibold text-ink-secondary">{scanMessage}</p>}
                {scanProgress && (
                  <div className="mt-3" role="progressbar" aria-valuenow={scanProgress.pct} aria-valuemin={0} aria-valuemax={100} aria-label="Scan progress">
                    <div className="h-2 overflow-hidden rounded-full" style={{ background: "var(--app-card)" }}>
                      <div className="h-full rounded-full bg-gradient-to-r from-accent to-brand-orange transition-all duration-500" style={{ width: `${scanProgress.pct}%` }} />
                    </div>
                    <p className="mt-1.5 text-xs font-semibold text-ink-muted">{scanProgress.stage} ({scanProgress.pct}%)</p>
                  </div>
                )}
              </form>

              <div className="glass-panel p-4 sm:p-5">
                <label htmlFor="lead-search" className="sr-only">Search leads</label>
                <div className="relative">
                  <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-muted">
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                  <input
                    id="lead-search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search by name, title, company, domain, tech, platform, location…"
                    className="field-input !py-3.5 !pl-12 !pr-12"
                  />
                  {query && (
                    <button
                      type="button"
                      aria-label="Clear search"
                      onClick={() => setQuery("")}
                      className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-ink-muted transition hover:bg-accent-soft hover:text-ink-primary"
                    >
                      ✕
                    </button>
                  )}
                </div>
                <div className="no-scrollbar mt-4 flex items-center gap-2 overflow-x-auto pb-1" aria-label="Quick signals">
                  <span className="shrink-0 text-xs font-extrabold uppercase tracking-[0.12em] text-ink-muted">Quick Signals:</span>
                  {PRESETS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={preset === item.id}
                      onClick={() => setPreset(item.id)}
                      className={`chip shrink-0 !px-4 !py-2 !text-[13px] transition ${
                        preset === item.id ? "!border-accent !bg-accent-soft !text-ink-primary" : "hover:text-ink-primary"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid items-start gap-4 xl:grid-cols-[260px_1fr]">
                <div className="xl:hidden">
                  <button
                    type="button"
                    aria-expanded={filtersOpen}
                    onClick={() => setFiltersOpen((value) => !value)}
                    className="btn-secondary w-full"
                  >
                    {filtersOpen ? "Hide filters" : "Show filters"}
                    {activeFilterCount > 0 ? ` (${activeFilterCount} active)` : ""}
                  </button>
                </div>
                <aside className={`glass-panel p-4 ${filtersOpen ? "" : "hidden"} xl:block`} aria-label="Lead filters">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-extrabold text-ink-primary">Filter Engine</h2>
                    <button
                      type="button"
                      className="text-sm font-bold text-accent transition hover:underline"
                      onClick={() => {
                        setSelectedPlatforms([]);
                        setSelectedIndustries([]);
                        setSelectedVerifications([]);
                        setPhoneOnly(false);
                        setPreset("all");
                        setQuery("");
                      }}
                    >
                      Reset All
                    </button>
                  </div>
                  <div className="mt-5 grid gap-6 sm:grid-cols-2 xl:block xl:space-y-6">
                    {filterGroup(
                      "Source Platform",
                      PLATFORMS.map((platform) => ({
                        label: platform,
                        count: platformCounts.get(platform) ?? 0,
                        checked: selectedPlatforms.includes(platform),
                        onToggle: () => toggleInList(selectedPlatforms, platform, setSelectedPlatforms),
                      })),
                    )}
                    {filterGroup(
                      "Industry",
                      [...industryCounts.keys()].slice(0, 8).map((industry) => ({
                        label: industry,
                        count: industryCounts.get(industry) ?? 0,
                        checked: selectedIndustries.includes(industry),
                        onToggle: () => toggleInList(selectedIndustries, industry, setSelectedIndustries),
                      })),
                    )}
                    {filterGroup(
                      "Email Status",
                      ["VERIFIED", "CATCH_ALL", "UNVERIFIED", "INVALID"].map((status) => ({
                        label: verificationLabel({ id: "", name: "", company: "", verificationStatus: status }),
                        count: leads.filter((lead) => String(lead.verificationStatus ?? "").toUpperCase() === status).length,
                        checked: selectedVerifications.includes(status),
                        onToggle: () => toggleInList(selectedVerifications, status, setSelectedVerifications),
                      })),
                    )}
                    <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-secondary">
                      <input type="checkbox" checked={phoneOnly} onChange={(event) => setPhoneOnly(event.target.checked)} className="h-4 w-4 accent-indigo-500" />
                      Direct phone only
                    </label>
                  </div>
                </aside>

                <div className="min-w-0">
                  <div className="glass-panel flex flex-wrap items-center gap-3 p-4">
                    <p className="text-[15px] font-semibold text-ink-primary" aria-live="polite">
                      Showing <strong className="text-accent">{filtered.length}</strong> B2B leads
                      {loading ? " (loading…)" : ""}
                    </p>
                    <div className="ml-auto flex flex-wrap items-center gap-2">
                      <label htmlFor="lead-sort" className="text-sm font-semibold text-ink-muted">Sort by:</label>
                      <select id="lead-sort" value={sort} onChange={(event) => setSort(event.target.value)} className="field-input !w-auto !px-3 !py-2 !text-sm">
                        <option value="score">AI Intent Score (Highest)</option>
                        <option value="recent">Most Recent</option>
                        <option value="name">Name (A–Z)</option>
                      </select>
                      <div className="flex rounded-xl border p-1" style={{ borderColor: "var(--app-border)" }} role="group" aria-label="View mode">
                        {(["grid", "table"] as ViewMode[]).map((mode) => (
                          <button
                            key={mode}
                            type="button"
                            aria-pressed={viewMode === mode}
                            onClick={() => setViewMode(mode)}
                            className={`rounded-lg px-3.5 py-2 text-sm font-bold capitalize transition ${
                              viewMode === mode ? "bg-gradient-to-br from-accent to-violet-600 text-white" : "text-ink-secondary hover:text-ink-primary"
                            }`}
                          >
                            {mode}
                          </button>
                        ))}
                      </div>
                      <button type="button" onClick={exportFiltered} className="btn-secondary !px-4 !py-2.5 text-[13px]">
                        Export CSV
                      </button>
                    </div>
                  </div>

                  {selectedIds.size > 0 && (
                    <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-accent/30 bg-accent-soft px-4 py-3" role="status">
                      <strong className="text-sm text-ink-primary">{selectedIds.size} selected</strong>
                      <button
                        type="button"
                        className="btn-primary !px-3.5 !py-2 text-[13px]"
                        onClick={() => void saveSelected()}
                      >
                        Save Selected
                      </button>
                      <button
                        type="button"
                        className="btn-secondary !px-3.5 !py-2 text-[13px]"
                        onClick={() => download("leadpulse-selected.csv", toCsv(leads.filter((lead) => selectedIds.has(lead.id))), "text/csv;charset=utf-8")}
                      >
                        Export Selected
                      </button>
                      <button
                        type="button"
                        className="btn-secondary !px-3.5 !py-2 text-[13px]"
                        onClick={() => exportCrmJson(leads.filter((lead) => selectedIds.has(lead.id)), "bulk")}
                      >
                        Export CRM JSON
                      </button>
                      {confirmBulkDelete ? (
                        <>
                          <button type="button" className="btn-primary !px-3.5 !py-2 text-[13px]" onClick={() => void deleteSelected()}>
                            Confirm Delete ({selectedIds.size})
                          </button>
                          <button type="button" className="btn-secondary !px-3.5 !py-2 text-[13px]" onClick={() => setConfirmBulkDelete(false)}>
                            Keep Leads
                          </button>
                        </>
                      ) : (
                        <button type="button" className="btn-secondary !px-3.5 !py-2 text-[13px]" onClick={() => setConfirmBulkDelete(true)}>
                          Delete Selected
                        </button>
                      )}
                      <button type="button" className="text-sm font-bold text-ink-secondary hover:text-ink-primary" onClick={() => { setSelectedIds(new Set()); setConfirmBulkDelete(false); }}>
                        Clear
                      </button>
                    </div>
                  )}

                  {loading ? (
                    <ul className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2 2xl:grid-cols-3" aria-busy="true" aria-label="Loading leads">
                      {[0, 1, 2, 3, 4, 5].map((index) => (
                        <li key={index} className="glass-panel animate-pulse p-5" aria-hidden="true">
                          <div className="flex gap-3">
                            <div className="h-12 w-12 shrink-0 rounded-2xl bg-accent-soft" />
                            <div className="flex-1">
                              <div className="h-4 w-2/3 rounded bg-accent-soft" />
                              <div className="mt-2 h-3 w-1/2 rounded bg-accent-soft" />
                            </div>
                          </div>
                          <div className="mt-5 h-3 w-full rounded bg-accent-soft" />
                          <div className="mt-2 h-3 w-5/6 rounded bg-accent-soft" />
                          <div className="mt-2 h-3 w-3/4 rounded bg-accent-soft" />
                          <div className="mt-5 grid grid-cols-2 gap-2.5">
                            <div className="h-11 rounded-xl bg-accent-soft" />
                            <div className="h-11 rounded-xl bg-accent-soft" />
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : filtered.length === 0 ? (
                    <div className="glass-panel mt-5 p-10 text-center">
                      <h3 className="font-display text-xl font-extrabold text-ink-primary">No leads match these filters</h3>
                      <p className="mx-auto mt-2 max-w-md text-ink-secondary">Try a broader keyword or reset the filters to see the full workspace.</p>
                      <button
                        type="button"
                        className="btn-primary mt-5"
                        onClick={() => {
                          setQuery("");
                          setPreset("all");
                          setSelectedPlatforms([]);
                          setSelectedIndustries([]);
                          setSelectedVerifications([]);
                          setPhoneOnly(false);
                        }}
                      >
                        Reset Filters
                      </button>
                    </div>
                  ) : viewMode === "grid" ? (
                    <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                      {filtered.slice(0, visibleCount).map((lead, index) => {
                        const saved = savedIds.has(lead.id);
                        const stage = effectiveStage(lead);
                        return (
                          <li key={lead.id} className="min-w-0 animate-rise-in" style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}>
                            <article
                              onClick={(event) => {
                                if ((event.target as HTMLElement).closest("button, a, input, label, textarea, select")) return;
                                setDrawerLeadId(lead.id);
                              }}
                              className="glass-panel group flex h-full cursor-pointer flex-col p-4 transition duration-300 hover:-translate-y-1 hover:shadow-lift sm:p-5"
                            >
                              <div className="flex items-start gap-3">
                                <span className="relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-sm font-extrabold text-white" style={{ background: avatarColor(lead.id || lead.name) }}>
                                  {initials(lead.name)}
                                  <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 bg-emerald-400" style={{ borderColor: "var(--app-card-solid)" }} aria-hidden="true" />
                                </span>
                                <div className="min-w-0 flex-1">
                                  <h3 className="truncate font-display text-[17px] font-extrabold text-ink-primary">{lead.name}</h3>
                                  <p className="truncate text-sm text-ink-secondary">{lead.jobTitle || "Decision Maker"}</p>
                                </div>
                                <label className="shrink-0 cursor-pointer p-1" aria-label={`Select ${lead.name}`}>
                                  <input
                                    type="checkbox"
                                    checked={selectedIds.has(lead.id)}
                                    onChange={() => toggleSelected(lead.id)}
                                    className="h-[18px] w-[18px] accent-indigo-500"
                                  />
                                </label>
                              </div>

                              <div className="mt-3 flex flex-wrap items-center gap-2">
                                <span className="chip">{lead.sourcePlatform || "Web"}</span>
                                <span className={`chip ${verificationLabel(lead) === "Verified" ? "!border-emerald-400/30 !bg-emerald-400/10 !text-emerald-500" : verificationLabel(lead) === "Catch-all" ? "!border-amber-400/30 !bg-amber-400/10 !text-amber-500" : ""}`}>
                                  {verificationLabel(lead) === "Verified" ? "✓ " : ""}{verificationLabel(lead)}
                                </span>
                                <span className="chip !border-accent/30 !bg-accent-soft !text-accent">↑ {leadScore(lead)}%</span>
                                <span className="chip">{stageLabel(stage)}</span>
                              </div>

                              <div className="mt-3 flex flex-wrap gap-1.5">
                                {leadTags(lead).map((tag) => (
                                  <span key={tag} className="rounded-full bg-violet-500/10 px-2.5 py-1 text-[11px] font-bold text-violet-400">
                                    {tag}
                                  </span>
                                ))}
                              </div>

                              <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-sm" style={{ borderColor: "var(--app-border)", background: "var(--app-elevated)" }}>
                                <span className="truncate font-bold text-ink-primary" title={lead.company}>{shortCompany(lead.company)}</span>
                                <span className="min-w-0 truncate text-right text-ink-muted">{[lead.industry, lead.companySize, lead.location].filter(Boolean).join(" | ")}</span>
                              </div>

                              {lead.intentSignal && (
                                <p className="mt-3 line-clamp-3 rounded-xl border border-accent/20 bg-accent-soft/50 px-3.5 py-3 text-sm leading-relaxed text-ink-secondary">
                                  <span aria-hidden="true" className="mr-1.5 text-brand-orange">⚡</span>
                                  {lead.intentSignal}
                                </p>
                              )}

                              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                                <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-ink-secondary">
                                  <span aria-hidden="true" className="text-emerald-400">✓</span>
                                  <span className="truncate">{lead.email || "No email yet"}</span>
                                </span>
                                {lead.phone && <span className="text-ink-muted">Direct</span>}
                                {lead.linkedinUrl && (
                                  <a href={profileUrl(lead)} target="_blank" rel="noreferrer" className="ml-auto font-bold text-accent underline-offset-4 hover:underline">
                                    Profile ↗
                                  </a>
                                )}
                              </div>

                              <div className="mt-auto grid grid-cols-2 gap-2.5 pt-4">
                                <button
                                  type="button"
                                  onClick={() => toggleSaved(lead.id)}
                                  aria-pressed={saved}
                                  className={saved ? "btn-secondary !border-amber-400/40 !bg-amber-400/10 !text-amber-500" : "btn-secondary"}
                                >
                                  <span aria-hidden="true">★</span> {saved ? "Saved" : "Save"}
                                </button>
                                <button type="button" onClick={() => setPitchLeadId(lead.id)} className="btn-primary">
                                  ✨ AI Pitch
                                </button>
                              </div>
                              <button
                                type="button"
                                onClick={() => setDrawerLeadId(lead.id)}
                                className="mt-3 w-full text-sm font-bold text-accent underline-offset-4 transition hover:underline"
                              >
                                View dossier →
                              </button>
                            </article>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <>
                      <div className="glass-panel mt-5 overflow-x-auto">
                      <table className="w-full min-w-[760px] text-left text-sm">
                        <thead>
                          <tr className="border-b text-xs uppercase tracking-wide text-ink-muted" style={{ borderColor: "var(--app-border)" }}>
                            <th className="px-5 py-4 font-extrabold">Lead</th>
                            <th className="px-5 py-4 font-extrabold">Company</th>
                            <th className="px-5 py-4 font-extrabold">Email</th>
                            <th className="px-5 py-4 font-extrabold">Score</th>
                            <th className="px-5 py-4 font-extrabold">Stage</th>
                            <th className="px-5 py-4 font-extrabold">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filtered.slice(0, visibleCount).map((lead) => (
                            <tr key={lead.id} className="border-b last:border-0 transition hover:bg-accent-soft/40" style={{ borderColor: "var(--app-border)" }}>
                              <td className="px-5 py-4">
                                <button type="button" onClick={() => setDrawerLeadId(lead.id)} className="flex items-center gap-3 text-left">
                                  <span className="grid h-9 w-9 shrink-0 self-center place-items-center rounded-lg text-xs font-extrabold text-white" style={{ background: avatarColor(lead.id || lead.name) }}>{initials(lead.name)}</span>
                                  <span className="min-w-0">
                                    <span className="block truncate font-bold text-ink-primary">{lead.name}</span>
                                    <span className="block text-ink-muted">{lead.jobTitle || "Decision Maker"}</span>
                                  </span>
                                </button>
                              </td>
                              <td className="px-5 py-4 font-semibold text-ink-primary" title={lead.company}>{shortCompany(lead.company)}</td>
                              <td className="px-5 py-4 text-ink-secondary">{lead.email || "—"}</td>
                              <td className="px-5 py-4 font-extrabold text-accent">{leadScore(lead)}%</td>
                              <td className="px-5 py-4"><span className="chip">{stageLabel(effectiveStage(lead))}</span></td>
                              <td className="px-5 py-4">
                                <button type="button" onClick={() => setPitchLeadId(lead.id)} className="font-bold text-accent underline-offset-4 hover:underline">AI Pitch</button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                      <p className="mt-2 text-center text-xs text-ink-muted xl:hidden">Scroll sideways to see all columns →</p>
                    </>
                  )}
                </div>
                {visibleCount < filtered.length && (
                  <div className="mt-5 text-center xl:col-span-2">
                    <button type="button" className="btn-secondary" onClick={() => setVisibleCount((count) => count + 24)}>
                      Show more leads ({filtered.length - visibleCount} remaining)
                    </button>
                  </div>
                )}
              </div>
            </section>
          )}

          {visibleTab === "pipeline" && (
            <section id="view-pipeline" role="tabpanel" aria-labelledby="pipeline-heading">
              <div className="glass-panel p-6">
                <SectionTitle hint="Drag cards between columns, or open a dossier to change stage — changes save to your CRM.">
                  <span id="pipeline-heading">Outreach Pipeline & Stage Tracker</span>
                </SectionTitle>
                <div className="flex flex-wrap gap-2" aria-label="Pipeline summary">
                  {analytics.stages.map((item) => (
                    <span key={item.stage} className="chip !px-4 !py-2">
                      {stageLabel(item.stage)}: <strong className="text-ink-primary">{item.count}</strong>
                    </span>
                  ))}
                  <span className="chip !px-4 !py-2">Saved: <strong className="text-ink-primary">{savedCount}</strong></span>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                {analytics.stages.map(({ stage }) => {
                  const stageLeads = leads.filter((lead) => effectiveStage(lead) === stage);
                  return (
                    <div
                      key={stage}
                      className="glass-panel min-h-64 min-w-0 p-4"
                      onDragOver={(event) => event.preventDefault()}
                      onDrop={(event) => {
                        event.preventDefault();
                        const id = event.dataTransfer.getData("text/plain") || dragLeadId;
                        if (id) setStage(id, stage);
                        setDragLeadId(null);
                      }}
                    >
                      <div className="mb-4 flex items-center justify-between">
                        <h3 className="font-display text-base font-extrabold text-ink-primary">{stageLabel(stage)}</h3>
                        <span className="chip">{stageLeads.length}</span>
                      </div>
                      <ul className="space-y-3">
                        {stageLeads.slice(0, 8).map((lead) => (
                          <li
                            key={lead.id}
                            draggable
                            onDragStart={(event) => {
                              event.dataTransfer.setData("text/plain", lead.id);
                              setDragLeadId(lead.id);
                            }}
                            className="cursor-grab rounded-2xl border p-3.5 transition hover:-translate-y-0.5 hover:shadow-card active:cursor-grabbing"
                            style={{ borderColor: "var(--app-border)", background: "var(--app-elevated)" }}
                          >
                            <button type="button" onClick={() => setDrawerLeadId(lead.id)} className="flex w-full items-center gap-3 text-left">
                              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-xs font-extrabold text-white" style={{ background: avatarColor(lead.id || lead.name) }}>{initials(lead.name)}</span>
                              <span className="min-w-0">
                                <span className="block truncate text-sm font-bold text-ink-primary">{lead.name}</span>
                                <span className="block truncate text-xs text-ink-muted">{lead.company} · {leadScore(lead)}%</span>
                              </span>
                            </button>
                          </li>
                        ))}
                        {stageLeads.length === 0 && <li className="rounded-xl border border-dashed p-4 text-center text-sm text-ink-muted" style={{ borderColor: "var(--app-border)" }}>Drop leads here</li>}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {visibleTab === "analytics" && (
            <section id="view-analytics" role="tabpanel" aria-labelledby="analytics-heading">
              <div className="glass-panel p-6">
                <SectionTitle hint="Computed live from the current workspace leads.">
                  <span id="analytics-heading">Market Intelligence & Pipeline Analytics</span>
                </SectionTitle>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {[
                    ["Total Leads", String(analytics.total), "workspace volume"],
                    ["High Intent", String(analytics.highIntent), "score 90+"],
                    ["Deliverability", `${analytics.verifiedPct}%`, "verified emails"],
                    ["Avg. Intent Score", `${analytics.avgScore}%`, "across workspace"],
                  ].map(([label, value, hint]) => (
                    <div key={label} className="rounded-2xl border p-5" style={{ borderColor: "var(--app-border)", background: "var(--app-elevated)" }}>
                      <p className="text-sm font-semibold text-ink-muted">{label}</p>
                      <p className="mt-2 font-display text-4xl font-black tracking-tight text-ink-primary">{value}</p>
                      <p className="mt-1 text-sm text-ink-muted">{hint}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
                <div className="glass-panel p-6">
                  <h3 className="font-display text-lg font-extrabold text-ink-primary">By Industry</h3>
                  <div className="mt-5 space-y-4">
                    {analytics.industries.slice(0, 6).map(([label, value], index) => (
                      <BarRow key={label} label={label} value={value} max={analytics.industries[0]?.[1] ?? 1} color={["#6366F1", "#06B6D4", "#F47B35", "#10B981", "#EC4899", "#8B5CF6"][index % 6]} />
                    ))}
                  </div>
                </div>
                <div className="glass-panel p-6">
                  <h3 className="font-display text-lg font-extrabold text-ink-primary">Intent Signals</h3>
                  <div className="mt-5 space-y-4">
                    {analytics.intents.slice(0, 6).map(([label, value], index) => (
                      <BarRow key={label} label={label} value={value} max={analytics.intents[0]?.[1] ?? 1} color={["#F59E0B", "#6366F1", "#10B981", "#06B6D4", "#EC4899", "#8B5CF6"][index % 6]} />
                    ))}
                  </div>
                </div>
                <div className="glass-panel p-6">
                  <h3 className="font-display text-lg font-extrabold text-ink-primary">Pipeline Funnel</h3>
                  <div className="mt-5 space-y-3">
                    {analytics.stages.map((item) => (
                      <BarRow key={item.stage} label={stageLabel(item.stage)} value={item.count} max={Math.max(1, analytics.total)} color="#6366F1" />
                    ))}
                  </div>
                </div>
                <div className="glass-panel p-6">
                  <h3 className="font-display text-lg font-extrabold text-ink-primary">Platform Mix</h3>
                  <div className="mt-5 space-y-4">
                    {analytics.platforms.slice(0, 6).map(([label, value], index) => (
                      <BarRow key={label} label={label} value={value} max={analytics.platforms[0]?.[1] ?? 1} color={["#06B6D4", "#6366F1", "#F47B35", "#10B981", "#EC4899", "#8B5CF6"][index % 6]} />
                    ))}
                  </div>
                </div>
              </div>
            </section>
          )}

          {visibleTab === "subscription" && (
            <section id="view-subscription" role="tabpanel" aria-label="Subscription">
              <SubscriptionPanel notify={notify} />
            </section>
          )}

          {visibleTab === "admin" && user?.isAdmin && (
            <section id="view-admin" role="tabpanel" aria-label="Admin dashboard">
              <AdminPanel notify={notify} currentUserEmail={user.email} />
            </section>
          )}
        </div>

        <p className="mt-8 text-center text-sm text-ink-muted">
          {source === "api" ? "Live workspace data from the API." : "Showing sample workspace data — start the API on port 5001 for live leads."}
        </p>
      </main>

      {drawerLead && (
        <div className="fixed inset-0 z-[70]" role="presentation">
          <button type="button" aria-label="Close lead details" className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setDrawerLeadId(null)} />
          <aside
            aria-labelledby="drawer-title"
            className="animate-view-enter absolute inset-y-0 right-0 flex w-full max-w-xl flex-col border-l shadow-lift"
            style={{ background: "var(--app-card-solid)", borderColor: "var(--app-border)" }}
          >
            <div className="flex items-start justify-between gap-4 border-b p-6" style={{ borderColor: "var(--app-border)" }}>
              <div className="flex items-center gap-4">
                <span className="grid h-14 w-14 place-items-center rounded-2xl text-base font-extrabold text-white" style={{ background: avatarColor(drawerLead.id || drawerLead.name) }}>
                  {initials(drawerLead.name)}
                </span>
                <div>
                  <h2 id="drawer-title" className="font-display text-2xl font-black tracking-tight text-ink-primary">{drawerLead.name}</h2>
                  <p className="text-sm text-ink-secondary">{drawerLead.jobTitle || "Decision Maker"} · {drawerLead.company}</p>
                </div>
              </div>
              <button type="button" onClick={() => setDrawerLeadId(null)} className="btn-secondary !px-3 !py-2" aria-label="Close details">✕</button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-6">
              <div className="flex flex-wrap gap-2">
                <span className="chip !border-accent/30 !bg-accent-soft !text-accent">Score {leadScore(drawerLead)}%</span>
                <span className="chip">{verificationLabel(drawerLead)}</span>
                <span className="chip">{stageLabel(effectiveStage(drawerLead))}</span>
                <span className="chip">{drawerLead.sourcePlatform || "Web"}</span>
              </div>

              <section>
                <h3 className="font-display text-base font-extrabold text-ink-primary">Contact Information</h3>
                <dl className="mt-3 divide-y rounded-2xl border" style={{ borderColor: "var(--app-border)" }}>
                  {[
                    ["Email", drawerLead.email || "—"],
                    ["Phone", drawerLead.phone || "—"],
                    ["Company", drawerLead.company],
                    ["Location", drawerLead.location || "—"],
                    ["Industry", drawerLead.industry || "—"],
                    ["Domain", drawerLead.domain || "—"],
                    ["Company size", drawerLead.companySize || "—"],
                  ].map(([term, value]) => (
                    <div key={term} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                      <dt className="font-semibold text-ink-muted">{term}</dt>
                      <dd className="truncate font-bold text-ink-primary">{value}</dd>
                    </div>
                  ))}
                </dl>
              </section>

              {editingLead && (
                <section>
                  <h3 className="font-display text-base font-extrabold text-ink-primary">Edit lead</h3>
                  <form
                    className="mt-3 grid gap-4 sm:grid-cols-2"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void saveEdit(drawerLead);
                    }}
                  >
                    <div>
                      <label htmlFor="edit-name" className="field-label">Name *</label>
                      <input id="edit-name" required value={editFields.name} onChange={(e) => setEditFields((c) => ({ ...c, name: e.target.value }))} className="field-input" />
                    </div>
                    <div>
                      <label htmlFor="edit-title" className="field-label">Job title</label>
                      <input id="edit-title" value={editFields.jobTitle ?? ""} onChange={(e) => setEditFields((c) => ({ ...c, jobTitle: e.target.value }))} className="field-input" />
                    </div>
                    <div>
                      <label htmlFor="edit-company" className="field-label">Company *</label>
                      <input id="edit-company" required value={editFields.company} onChange={(e) => setEditFields((c) => ({ ...c, company: e.target.value }))} className="field-input" />
                    </div>
                    <div>
                      <label htmlFor="edit-email" className="field-label">Email</label>
                      <input id="edit-email" type="email" value={editFields.email ?? ""} onChange={(e) => setEditFields((c) => ({ ...c, email: e.target.value }))} className="field-input" />
                    </div>
                    <div>
                      <label htmlFor="edit-phone" className="field-label">Phone</label>
                      <input id="edit-phone" value={editFields.phone ?? ""} onChange={(e) => setEditFields((c) => ({ ...c, phone: e.target.value }))} className="field-input" />
                    </div>
                    <div>
                      <label htmlFor="edit-location" className="field-label">Location</label>
                      <input id="edit-location" value={editFields.location ?? ""} onChange={(e) => setEditFields((c) => ({ ...c, location: e.target.value }))} className="field-input" />
                    </div>
                    <div>
                      <label htmlFor="edit-industry" className="field-label">Industry</label>
                      <select id="edit-industry" value={editFields.industry ?? ""} onChange={(e) => setEditFields((c) => ({ ...c, industry: e.target.value }))} className="field-input">
                        <option value="">—</option>
                        {INDUSTRIES.map((industry) => <option key={industry}>{industry}</option>)}
                        {editFields.industry && !INDUSTRIES.includes(editFields.industry) ? <option>{editFields.industry}</option> : null}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="edit-size" className="field-label">Company size</label>
                      <select id="edit-size" value={editFields.companySize ?? ""} onChange={(e) => setEditFields((c) => ({ ...c, companySize: e.target.value }))} className="field-input">
                        <option value="">—</option>
                        {["1-10", "11-50", "51-200", "201-500", "500+"].map((size) => <option key={size}>{size}</option>)}
                        {editFields.companySize && !["1-10", "11-50", "51-200", "201-500", "500+"].includes(editFields.companySize) ? <option>{editFields.companySize}</option> : null}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="edit-domain" className="field-label">Domain</label>
                      <input id="edit-domain" value={editFields.domain ?? ""} onChange={(e) => setEditFields((c) => ({ ...c, domain: e.target.value }))} className="field-input" />
                    </div>
                    <div>
                      <label htmlFor="edit-linkedin" className="field-label">LinkedIn URL</label>
                      <input id="edit-linkedin" value={editFields.linkedinUrl ?? ""} onChange={(e) => setEditFields((c) => ({ ...c, linkedinUrl: e.target.value }))} className="field-input" />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="edit-platform" className="field-label">Source platform</label>
                      <input id="edit-platform" value={editFields.sourcePlatform ?? ""} onChange={(e) => setEditFields((c) => ({ ...c, sourcePlatform: e.target.value }))} className="field-input" />
                    </div>
                    <div className="sm:col-span-2 flex justify-end gap-2">
                      <button type="button" className="btn-secondary !px-4 !py-2 text-sm" onClick={() => setEditingLead(false)}>Cancel</button>
                      <button type="submit" disabled={savingEdit} className="btn-primary !px-4 !py-2 text-sm">{savingEdit ? "Saving…" : "Save Changes"}</button>
                    </div>
                  </form>
                </section>
              )}

              {drawerLead.intentSignal && (
                <section className="rounded-2xl border border-accent/20 bg-accent-soft/50 p-4">
                  <h3 className="text-sm font-extrabold uppercase tracking-wide text-ink-muted">Intent signal</h3>
                  <p className="mt-2 leading-relaxed text-ink-secondary">{drawerLead.intentSignal}</p>
                </section>
              )}

              <section>
                <label htmlFor="lead-notes" className="field-label">Notes</label>
                <textarea
                  id="lead-notes"
                  rows={4}
                  value={notes[drawerLead.id] ?? drawerLead.notes ?? ""}
                  onChange={(event) => setNotes((current) => ({ ...current, [drawerLead.id]: event.target.value }))}
                  placeholder="Context for outreach and qualification…"
                  className="field-input resize-y"
                />
                <div className="mt-2 flex items-center gap-3">
                  <button
                    type="button"
                    disabled={savingNoteId === drawerLead.id}
                    onClick={() => void saveLeadNote(drawerLead)}
                    className="btn-secondary !px-3.5 !py-2 text-[13px]"
                  >
                    {savingNoteId === drawerLead.id ? "Saving…" : "Save Note"}
                  </button>
                  <span className="text-xs text-ink-muted">
                    {isDbLead(drawerLead) ? "Saved to the CRM database." : "Stored in this browser for sample/local leads."}
                  </span>
                </div>
              </section>

              <section>
                <label htmlFor="lead-stage" className="field-label">Pipeline stage</label>
                <select
                  id="lead-stage"
                  value={effectiveStage(drawerLead)}
                  onChange={(event) => setStage(drawerLead.id, event.target.value as PipelineStage)}
                  className="field-input"
                >
                  {(["discovered", "qualified", "contacted", "won"] as PipelineStage[]).map((stage) => (
                    <option key={stage} value={stage}>{stageLabel(stage)}</option>
                  ))}
                </select>
              </section>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t p-5" style={{ borderColor: "var(--app-border)" }}>
              <button type="button" onClick={() => toggleSaved(drawerLead.id)} className="btn-secondary">
                ★ {savedIds.has(drawerLead.id) ? "Saved" : "Save Lead"}
              </button>
              <button type="button" onClick={() => { setPitchLeadId(drawerLead.id); setDrawerLeadId(null); }} className="btn-primary">
                ✨ AI Pitch
              </button>
              {drawerLead.email && (
                <a href={`mailto:${drawerLead.email}`} className="btn-secondary col-span-2 sm:col-span-1">Compose Email</a>
              )}
              <button type="button" onClick={() => (editingLead ? setEditingLead(false) : startEdit(drawerLead))} className="btn-secondary">
                {editingLead ? "Close Edit Form" : "Edit Lead"}
              </button>
              {confirmDeleteLead ? (
                <>
                  <button type="button" onClick={() => void deleteLead(drawerLead)} className="btn-primary">
                    Confirm Delete
                  </button>
                  <button type="button" onClick={() => setConfirmDeleteLead(false)} className="btn-secondary">
                    Keep Lead
                  </button>
                </>
              ) : (
                <button type="button" onClick={() => setConfirmDeleteLead(true)} className="btn-secondary">
                  Delete Lead
                </button>
              )}
              <button type="button" onClick={() => exportCrmJson([drawerLead], drawerLead.company)} className="btn-secondary col-span-2">
                Export CRM JSON
              </button>
              <a
                href={profileUrl(drawerLead)}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary col-span-2 sm:col-span-1"
              >
                Open LinkedIn ↗
              </a>
            </div>
          </aside>
        </div>
      )}

      {pitchLead && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="presentation">
          <button type="button" aria-label="Close AI pitch studio" className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setPitchLeadId(null)} />
          <div role="dialog" aria-modal="true" aria-labelledby="pitch-title" className="glass-panel animate-view-enter relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-y-auto p-6 sm:p-7" style={{ background: "var(--app-card-solid)" }}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="pitch-title" className="font-display text-2xl font-black tracking-tight text-ink-primary">AI Cold Outreach Studio</h2>
                <p className="mt-1 text-sm text-ink-secondary">Targeting <strong className="text-ink-primary">{pitchLead.name}</strong> ({pitchLead.company})</p>
              </div>
              <button type="button" onClick={() => setPitchLeadId(null)} className="btn-secondary !px-3 !py-2" aria-label="Close">✕</button>
            </div>

            <div className="mt-5 flex gap-2" role="tablist" aria-label="Outreach channel">
              {(["email", "linkedin", "sms"] as PitchChannel[]).map((channel) => (
                <button
                  key={channel}
                  type="button"
                  role="tab"
                  aria-selected={pitchChannel === channel}
                  onClick={() => setPitchChannel(channel)}
                  className={`rounded-xl px-4 py-2.5 text-sm font-bold capitalize transition ${pitchChannel === channel ? "bg-gradient-to-br from-accent to-violet-600 text-white" : "btn-secondary !px-4 !py-2.5"}`}
                >
                  {channel === "email" ? "Cold Email" : channel === "linkedin" ? "LinkedIn DM" : "SMS"}
                </button>
              ))}
            </div>

            <label htmlFor="pitch-offering" className="field-label mt-5">Your offering</label>
            <input id="pitch-offering" value={offering} onChange={(event) => setOffering(event.target.value)} placeholder="e.g. verified intent-scored leads for your SDR team" className="field-input" />

            <label htmlFor="pitch-output" className="field-label mt-5">Generated message</label>
            <textarea id="pitch-output" readOnly rows={9} value={pitchText} className="field-input resize-y leading-relaxed" />

            <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button type="button" className="btn-secondary" onClick={() => setPitchLeadId(null)}>Close</button>
              <button
                type="button"
                className="btn-primary"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(pitchText);
                    notify("AI pitch copied to clipboard.", "success");
                  } catch {
                    notify("Copy failed — select the text manually.", "error");
                  }
                }}
              >
                Copy Message
              </button>
            </div>
          </div>
        </div>
      )}

      {showAddLead && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto p-4" role="presentation">
          <button type="button" aria-label="Close add prospect" className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setShowAddLead(false)} />
          <form onSubmit={handleAddLead} className="glass-panel animate-view-enter relative my-8 w-full max-w-2xl p-6 sm:p-7" style={{ background: "var(--app-card-solid)" }}>
            <div className="flex items-start justify-between gap-4">
              <h2 className="font-display text-2xl font-black tracking-tight text-ink-primary">Add Custom Prospect</h2>
              <button type="button" onClick={() => setShowAddLead(false)} className="btn-secondary !px-3 !py-2" aria-label="Close">✕</button>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="new-name" className="field-label">Name *</label>
                <input id="new-name" name="name" required placeholder="Jordan Miller" className="field-input" />
              </div>
              <div>
                <label htmlFor="new-title" className="field-label">Job title *</label>
                <input id="new-title" name="title" required placeholder="Head of Growth" className="field-input" />
              </div>
              <div>
                <label htmlFor="new-company" className="field-label">Company *</label>
                <input id="new-company" name="company" required placeholder="Zenith Media" className="field-input" />
              </div>
              <div>
                <label htmlFor="new-industry" className="field-label">Industry</label>
                <select id="new-industry" name="industry" className="field-input" defaultValue="SaaS">
                  {INDUSTRIES.map((industry) => <option key={industry}>{industry}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="new-email" className="field-label">Email</label>
                <input id="new-email" name="email" type="email" placeholder="jordan@zenith.io" className="field-input" />
              </div>
              <div>
                <label htmlFor="new-phone" className="field-label">Phone</label>
                <input id="new-phone" name="phone" placeholder="+1 (415) 555-0199" className="field-input" />
              </div>
              <div>
                <label htmlFor="new-size" className="field-label">Company size</label>
                <select id="new-size" name="size" className="field-input" defaultValue="51-200">
                  {["1-10", "11-50", "51-200", "201-500", "500+"].map((size) => <option key={size}>{size}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="new-platform" className="field-label">Source platform</label>
                <select id="new-platform" name="platform" className="field-input" defaultValue="LinkedIn">
                  <option>LinkedIn</option><option>Twitter / X</option><option>Upwork</option><option>Apollo</option><option>Custom Domain</option>
                </select>
              </div>
              <div>
                <label htmlFor="new-linkedin" className="field-label">LinkedIn URL</label>
                <input id="new-linkedin" name="linkedin" type="url" placeholder="https://www.linkedin.com/in/…" className="field-input" />
              </div>
              <div>
                <label htmlFor="new-intent" className="field-label">Intent signal</label>
                <input id="new-intent" name="intent" placeholder="Expanding sales pipeline tools in Q3; hiring SDRs" className="field-input" />
              </div>
            </div>
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button type="button" className="btn-secondary" onClick={() => setShowAddLead(false)}>Cancel</button>
              <button type="submit" disabled={addingLead} className="btn-primary">{addingLead ? "Adding…" : "Add & Enrich"}</button>
            </div>
          </form>
        </div>
      )}

      {showIntegrations && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="presentation">
          <button type="button" aria-label="Close integrations" className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setShowIntegrations(false)} />
          <div role="dialog" aria-modal="true" aria-labelledby="integrations-title" className="glass-panel animate-view-enter relative w-full max-w-2xl p-6 sm:p-7" style={{ background: "var(--app-card-solid)" }}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="integrations-title" className="font-display text-2xl font-black tracking-tight text-ink-primary">Integrations Hub</h2>
                <p className="mt-1 text-sm text-ink-secondary">Only capabilities that work end-to-end are shown. Unimplemented providers are hidden until ready.</p>
              </div>
              <button type="button" onClick={() => setShowIntegrations(false)} className="btn-secondary !px-3 !py-2" aria-label="Close">✕</button>
            </div>
            <ul className="mt-6 divide-y" aria-label="Available integrations">
              <li className="flex items-center gap-4 py-4" style={{ borderColor: "var(--app-border)" }}>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold text-ink-primary">Generic CRM export (JSON)</span>
                  <span className="block text-sm text-ink-muted">Download leads as import-ready JSON for any CRM. Use bulk-select in Discovery, or per-lead export in the dossier.</span>
                </span>
                <button
                  type="button"
                  onClick={() => exportCrmJson(leads, "integrations hub")}
                  className="btn-primary !px-4 !py-2 text-[13px]"
                >
                  Download JSON
                </button>
              </li>
              <li className="flex items-center gap-4 py-4" style={{ borderColor: "var(--app-border)" }}>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold text-ink-primary">Serper.dev discovery</span>
                  <span className="block text-sm text-ink-muted">Live Google discovery powers Run Targeted Scan. Managed by the API server — nothing to connect here.</span>
                </span>
                <span className="chip !border-emerald-400/30 !bg-emerald-400/10 !text-emerald-400">Active via API</span>
              </li>
            </ul>
            <p className="mt-3 text-sm text-ink-muted">
              Salesforce, HubSpot, Google Sheets and direct provider connects (Apollo / People Data Labs) are not implemented yet and are intentionally hidden until they work end-to-end.
            </p>
            <div className="mt-2 flex justify-end">
              <button type="button" className="btn-secondary" onClick={() => setShowIntegrations(false)}>Done</button>
            </div>
          </div>
        </div>
      )}

      <NovaChat />

      <div aria-live="polite" className="pointer-events-none fixed bottom-24 right-5 z-[90] flex w-[min(92vw,380px)] flex-col gap-2">
        {toasts.map((toast) => (
          <p
            key={toast.id}
            className={`animate-view-enter pointer-events-auto rounded-2xl border px-4 py-3.5 text-sm font-semibold shadow-lift ${
              toast.tone === "error"
                ? "border-rose-400/40 bg-rose-500/15 text-rose-200"
                : toast.tone === "info"
                  ? "border-sky-400/30 bg-sky-500/15 text-sky-200"
                  : "border-emerald-400/30 bg-emerald-500/15 text-emerald-200"
            }`}
            style={{ backdropFilter: "blur(14px)" }}
          >
            {toast.message}
          </p>
        ))}
      </div>
    </div>
  );
}

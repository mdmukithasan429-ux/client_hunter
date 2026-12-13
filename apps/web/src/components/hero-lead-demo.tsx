"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import Link from "next/link";
import { initials, leadScore, verificationLabel } from "@/lib/lead-utils";
import { sampleLeads } from "@/lib/sample-leads";
import type { Lead } from "@/lib/types";

type SegmentId = "all" | "saas-ai" | "fintech" | "security" | "ecommerce";
type DraftChannel = "email" | "linkedin";

const SEGMENTS: Array<{ id: SegmentId; label: string; query: string }> = [
  { id: "all", label: "All Prospects", query: "Decision makers · verified B2B" },
  { id: "saas-ai", label: "SaaS & AI", query: "VP / Founder · SaaS & AI" },
  { id: "fintech", label: "Fintech", query: "Sales Leadership · Fintech" },
  { id: "security", label: "Security", query: "CTO · Cybersecurity" },
  { id: "ecommerce", label: "E-Commerce", query: "Growth Lead · E-Commerce" },
];

function matchesSegment(lead: Lead, segment: SegmentId): boolean {
  const industry = (lead.industry ?? "").toLowerCase();
  switch (segment) {
    case "saas-ai":
      return industry.includes("saas") || industry.includes("ai");
    case "fintech":
      return industry.includes("fintech");
    case "security":
      return industry.includes("cyber") || industry.includes("security");
    case "ecommerce":
      return industry.includes("commerce");
    default:
      return true;
  }
}

function buildOutreachDraft(lead: Lead, channel: DraftChannel): string {
  const firstName = lead.name.split(/\s+/)[0] || lead.name;
  const signal = lead.intentSignal?.trim() || `scaling ${lead.company}'s outbound pipeline`;

  if (channel === "linkedin") {
    return `Hi ${firstName} — noticed ${lead.company} is ${signal.charAt(0).toLowerCase()}${signal.slice(1)} Open to comparing notes on verified B2B prospecting?`;
  }
  return `Subject: ${lead.company} outbound idea\n\nHi ${firstName}, saw that ${lead.company} is ${signal.charAt(0).toLowerCase()}${signal.slice(1)} Happy to share a verified sample list for your team.`;
}

function badgeStyle(status: string): { className: string; color?: string } {
  if (status === "Verified") {
    return { className: "border-emerald-500/30 bg-emerald-500/12", color: "var(--success)" };
  }
  if (status === "Catch-all") {
    return { className: "border-amber-500/30 bg-amber-500/12", color: "var(--warning)" };
  }
  return { className: "border-slate-400/30 bg-slate-400/10 text-ink-muted" };
}

export function HeroLeadDemo() {
  const baseId = useId();
  const [segment, setSegment] = useState<SegmentId>("all");
  const [selectedId, setSelectedId] = useState<string>(sampleLeads[0]?.id ?? "");
  const [channel, setChannel] = useState<DraftChannel>("email");
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<number | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const visibleLeads = useMemo(
    () => sampleLeads.filter((lead) => matchesSegment(lead, segment)).slice(0, 4),
    [segment],
  );

  const activeLead = useMemo(
    () => visibleLeads.find((lead) => lead.id === selectedId) ?? visibleLeads[0] ?? sampleLeads[0],
    [visibleLeads, selectedId],
  );

  const activeSegment = SEGMENTS.find((item) => item.id === segment) ?? SEGMENTS[0];
  const draftText = activeLead ? buildOutreachDraft(activeLead, channel) : "";
  const statusLabel = activeLead ? verificationLabel(activeLead) : "Unknown";

  useEffect(
    () => () => {
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
    },
    [],
  );

  function selectSegment(next: SegmentId) {
    setSegment(next);
    const firstMatch = sampleLeads.find((lead) => matchesSegment(lead, next));
    if (firstMatch) setSelectedId(firstMatch.id);
    setCopied(false);
  }

  function onTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex = index;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % SEGMENTS.length;
    else if (event.key === "ArrowLeft") nextIndex = (index - 1 + SEGMENTS.length) % SEGMENTS.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = SEGMENTS.length - 1;
    else return;

    event.preventDefault();
    const target = SEGMENTS[nextIndex];
    selectSegment(target.id);
    const button = tabRefs.current[nextIndex];
    button?.focus();
    button?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  async function copyDraft() {
    if (!draftText) return;
    try {
      await navigator.clipboard.writeText(draftText);
      setCopied(true);
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable in restricted contexts; ignore silently.
    }
  }

  return (
    <section
      aria-label="Interactive lead scan preview"
      className="mx-auto mt-14 max-w-5xl overflow-hidden rounded-[22px] border text-left shadow-lift"
      style={{ borderColor: "var(--app-border)", background: "var(--app-card-solid)" }}
    >
      {/* Window bar + live filter query */}
      <div
        className="flex flex-wrap items-center gap-3 border-b px-4 py-3 sm:px-5"
        style={{ borderColor: "var(--app-border)", background: "var(--app-elevated)" }}
      >
        <div className="flex items-center gap-2" aria-hidden="true">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
        </div>
        <p
          className="min-w-0 flex-1 truncate rounded-lg border px-3 py-1.5 text-xs font-medium text-ink-secondary"
          style={{ borderColor: "var(--app-border)", background: "var(--app-card)" }}
        >
          <span className="text-ink-muted">Scan query:</span> {activeSegment.query}
        </p>
        <span className="chip !border-emerald-500/30 !bg-emerald-500/10" style={{ color: "var(--success)" }}>
          <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
          Interactive Preview
        </span>
      </div>

      {/* Single-row segment tablist */}
      <div className="border-b px-4 sm:px-5" style={{ borderColor: "var(--app-border)" }}>
        <div
          role="tablist"
          aria-label="Prospect segments"
          className="no-scrollbar flex flex-nowrap items-center gap-1 overflow-x-auto"
        >
          {SEGMENTS.map((item, index) => {
            const isSelected = segment === item.id;
            return (
              <button
                key={item.id}
                ref={(el) => {
                  tabRefs.current[index] = el;
                }}
                id={`${baseId}-tab-${item.id}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => selectSegment(item.id)}
                onKeyDown={(event) => onTabKeyDown(event, index)}
                className={`relative shrink-0 px-3.5 py-3 text-xs font-bold transition sm:text-[13px] ${
                  isSelected ? "text-ink-primary" : "text-ink-muted hover:text-ink-secondary"
                }`}
              >
                {item.label}
                {isSelected && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-2 bottom-0 border-b-[2.5px] border-brand-orange"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tabpanel: prospect list + live dossier */}
      <div
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${segment}`}
        className="grid gap-4 p-4 sm:p-5 lg:grid-cols-[1.15fr_0.85fr]"
      >
        <div>
          <ul className="space-y-2.5" aria-label="Matched prospects">
            {visibleLeads.map((lead) => {
              const isCurrent = activeLead?.id === lead.id;
              const label = verificationLabel(lead);
              return (
                <li key={lead.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(lead.id);
                      setCopied(false);
                    }}
                    aria-pressed={isCurrent}
                    className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition ${
                      isCurrent
                        ? "border-accent/60 shadow-sm"
                        : "hover:border-brand-orange/40"
                    }`}
                    style={{
                      borderColor: isCurrent ? "var(--app-border-strong)" : "var(--app-border)",
                      background: isCurrent ? "var(--accent-soft)" : "var(--app-card)",
                    }}
                  >
                    <span
                      className="grid h-10 w-10 shrink-0 place-items-center rounded-[10px] text-xs font-extrabold text-white"
                      style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)" }}
                    >
                      {initials(lead.name)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold text-ink-primary">{lead.name}</span>
                      <span className="block truncate text-xs text-ink-muted">
                        {lead.jobTitle} · {lead.company}
                      </span>
                    </span>
                    <span
                      className={`hidden rounded-full border px-2.5 py-0.5 text-[11px] font-bold sm:inline-flex ${badgeStyle(label).className}`}
                      style={badgeStyle(label).color ? { color: badgeStyle(label).color } : undefined}
                    >
                      {label}
                    </span>
                    <span className="min-w-9 rounded-lg border border-accent/30 bg-accent-soft px-2 py-1 text-center text-xs font-extrabold text-ink-primary">
                      {leadScore(lead)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {activeLead && (
          <aside
            aria-label="Selected prospect dossier"
            className="flex flex-col justify-between rounded-2xl border p-4"
            style={{ borderColor: "var(--app-border)", background: "var(--app-elevated)" }}
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-brand-orange">
                    Live Dossier · {activeLead.sourcePlatform || "LinkedIn"}
                  </p>
                  <h2 className="mt-1 truncate font-display text-lg font-extrabold text-ink-primary">
                    {activeLead.name}
                  </h2>
                  <p className="truncate text-xs text-ink-secondary">
                    {activeLead.jobTitle} at {activeLead.company}
                    {activeLead.location ? ` · ${activeLead.location}` : ""}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${badgeStyle(statusLabel).className}`}
                  style={badgeStyle(statusLabel).color ? { color: badgeStyle(statusLabel).color } : undefined}
                >
                  {statusLabel}
                </span>
              </div>

              <dl className="mt-3.5 grid grid-cols-2 gap-2.5 rounded-xl border p-3 text-xs" style={{ borderColor: "var(--app-border)", background: "var(--app-card)" }}>
                <div className="min-w-0 col-span-2">
                  <dt className="text-[11px] font-semibold text-ink-muted">Verified Contact</dt>
                  <dd className="mt-0.5 truncate font-semibold text-ink-primary">
                    {activeLead.email || "Pending enrichment"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-semibold text-ink-muted">Industry</dt>
                  <dd className="mt-0.5 truncate font-semibold text-ink-secondary">{activeLead.industry || "B2B"}</dd>
                </div>
                <div>
                  <dt className="text-[11px] font-semibold text-ink-muted">Intent Score</dt>
                  <dd className="mt-0.5 font-extrabold text-ink-primary">{leadScore(activeLead)} / 100</dd>
                </div>
              </dl>

              {activeLead.intentSignal && (
                <p className="mt-3 text-xs leading-relaxed text-ink-secondary">
                  <strong className="font-bold text-ink-primary">Signal:</strong> {activeLead.intentSignal}
                </p>
              )}

              <div className="mt-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-ink-muted">
                    Outreach Draft
                  </span>
                  <div className="inline-flex rounded-lg border p-0.5" style={{ borderColor: "var(--app-border)", background: "var(--app-card)" }}>
                    {(["email", "linkedin"] as const).map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => {
                          setChannel(item);
                          setCopied(false);
                        }}
                        aria-pressed={channel === item}
                        className={`rounded-md px-2.5 py-1 text-[11px] font-bold capitalize transition ${
                          channel === item ? "bg-accent text-white" : "text-ink-muted hover:text-ink-primary"
                        }`}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>
                <p
                  className="mt-2 whitespace-pre-line rounded-xl border p-3 text-xs leading-relaxed text-ink-secondary"
                  style={{ borderColor: "var(--app-border)", background: "var(--app-card)" }}
                >
                  {draftText}
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3" style={{ borderColor: "var(--app-border)" }}>
              <button type="button" onClick={copyDraft} className="btn-secondary !px-3.5 !py-2 !text-xs">
                {copied ? "Copied draft" : "Copy draft"}
              </button>
              <Link href="/dashboard" className="text-xs font-bold text-brand-orange underline-offset-4 hover:underline">
                Run full scan in Dashboard →
              </Link>
            </div>
          </aside>
        )}
      </div>
    </section>
  );
}

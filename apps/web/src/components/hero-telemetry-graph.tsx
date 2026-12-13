"use client";

import { useState } from "react";
import type { CSSProperties } from "react";

interface ChannelMetric {
  label: string;
  heightPct: number;
  minScale: number;
  maxScale: number;
  delay: string;
  leadsPerMin: string;
}

const INTAKE_CHANNELS: ChannelMetric[] = [
  { label: "LinkedIn", heightPct: 92, minScale: 0.78, maxScale: 1, delay: "0s", leadsPerMin: "48/m" },
  { label: "Apollo", heightPct: 78, minScale: 0.74, maxScale: 0.98, delay: "0.45s", leadsPerMin: "39/m" },
  { label: "PDL", heightPct: 70, minScale: 0.72, maxScale: 0.96, delay: "0.9s", leadsPerMin: "34/m" },
  { label: "Crunchbase", heightPct: 62, minScale: 0.7, maxScale: 0.95, delay: "1.35s", leadsPerMin: "29/m" },
  { label: "Domains", heightPct: 84, minScale: 0.76, maxScale: 1, delay: "1.8s", leadsPerMin: "42/m" },
  { label: "SMTP", heightPct: 96, minScale: 0.82, maxScale: 1, delay: "2.25s", leadsPerMin: "99.4%" },
];

const ACCURACY_LAYERS = [
  { label: "MX Record & Domain Check", pct: 99.8, color: "var(--accent)" },
  { label: "SMTP Mailbox Handshake", pct: 99.4, color: "var(--success)" },
  { label: "Catch-All & Bounce Guard", pct: 98.9, color: "var(--accent-orange)" },
];

const PIPELINE_STAGES = [
  { step: "01", title: "Multi-Source Intake", detail: "7 live discovery streams", delay: "0s" },
  { step: "02", title: "Triple-Layer Verify", detail: "MX + SMTP real-time check", delay: "1.5s" },
  { step: "03", title: "Intent Scoring", detail: "Hiring, funding & tech signals", delay: "3s" },
];

export function HeroTelemetryGraph() {
  const [paused, setPaused] = useState(false);

  return (
    <div
      aria-label="Live pipeline telemetry graph"
      data-telemetry-paused={paused ? "true" : "false"}
      className="mx-auto mt-14 max-w-5xl overflow-hidden rounded-[22px] border text-left shadow-lift"
      style={{ borderColor: "var(--app-border)", background: "var(--app-card-solid)" }}
    >
      {/* Window header */}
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
          className="min-w-0 flex-1 truncate rounded-lg border px-3 py-1 text-center text-xs font-medium text-ink-secondary"
          style={{ borderColor: "var(--app-border)", background: "var(--app-card)" }}
        >
          lead.codernest.cloud/telemetry
        </p>
        <div className="flex items-center gap-2">
          <span className="chip !border-emerald-500/30 !bg-emerald-500/10" style={{ color: "var(--success)" }}>
            <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
            Live Stream
          </span>
          <button
            type="button"
            onClick={() => setPaused((prev) => !prev)}
            aria-label={paused ? "Play graph animation" : "Pause graph animation"}
            className="rounded-lg border px-2.5 py-1 text-[11px] font-bold text-ink-secondary transition hover:border-brand-orange/50 hover:text-ink-primary"
            style={{ borderColor: "var(--app-border)", background: "var(--app-card)" }}
          >
            {paused ? "Play" : "Pause"}
          </button>
        </div>
      </div>

      {/* Main grid: Animated Intake Velocity Graph + Verification Accuracy & Loop */}
      <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-[1.25fr_0.95fr]">
        {/* Left: Real-Time Lead Intake Graph */}
        <div
          className="relative overflow-hidden rounded-2xl border p-4 sm:p-5"
          style={{ borderColor: "var(--app-border)", background: "var(--app-elevated)" }}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-brand-orange">
                Lead Intake Velocity
              </p>
              <p className="mt-1 font-display text-xl font-black tracking-tight text-ink-primary sm:text-2xl">
                Real-Time Discovery &amp; Enrichment
              </p>
            </div>
            <div className="text-right">
              <p className="font-display text-lg font-black text-ink-primary">&lt;3s</p>
              <p className="text-[11px] font-semibold text-ink-muted">Avg. per lead</p>
            </div>
          </div>

          {/* Animated Bar Chart + Compositor Scan Sweep */}
          <div
            className="relative mt-6 rounded-xl border px-3 pb-3 pt-6 sm:px-4"
            style={{ borderColor: "var(--app-border)", background: "var(--app-card)" }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-1/3 overflow-hidden"
            >
              <div
                className="telemetry-sweep h-full w-full"
                style={{
                  background: "linear-gradient(90deg, transparent, var(--accent-soft), transparent)",
                }}
              />
            </div>

            {/* Subtle horizontal reference lines */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-4 top-6 bottom-10 flex flex-col justify-between">
              <span className="border-t border-dashed" style={{ borderColor: "var(--app-border)" }} />
              <span className="border-t border-dashed" style={{ borderColor: "var(--app-border)" }} />
              <span className="border-t border-dashed" style={{ borderColor: "var(--app-border)" }} />
            </div>

            <div className="relative z-10 grid h-44 grid-cols-6 items-end gap-2 sm:gap-3">
              {INTAKE_CHANNELS.map((item) => {
                const barStyle = {
                  height: `${item.heightPct}%`,
                  background: "linear-gradient(180deg, var(--accent) 0%, var(--accent-2) 65%, var(--accent-orange) 140%)",
                  "--bar-min": String(item.minScale),
                  "--bar-max": String(item.maxScale),
                  "--bar-delay": item.delay,
                } as CSSProperties;

                return (
                  <div key={item.label} className="flex h-full flex-col items-center justify-end gap-2">
                    <span className="shrink-0 text-[10px] font-bold text-ink-muted sm:text-[11px]">
                      {item.leadsPerMin}
                    </span>
                    <div
                      className="flex min-h-0 w-full max-w-[38px] flex-1 items-end rounded-t-lg p-0.5"
                      style={{ background: "var(--app-elevated)" }}
                    >
                      <div
                        className="telemetry-bar w-full rounded-t-md"
                        style={barStyle}
                      />
                    </div>
                    <span className="shrink-0 truncate text-[10px] font-semibold text-ink-secondary sm:text-[11px]">
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: 99.4% Accuracy Meter + Pipeline Stage Loop */}
        <div className="flex flex-col gap-4">
          <div
            className="rounded-2xl border p-4 sm:p-5"
            style={{ borderColor: "var(--app-border)", background: "var(--app-elevated)" }}
          >
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-ink-muted">
                Verification Accuracy
              </p>
              <span className="font-display text-2xl font-black" style={{ color: "var(--success)" }}>
                99.4%
              </span>
            </div>

            <ul className="mt-4 space-y-3">
              {ACCURACY_LAYERS.map((layer) => (
                <li key={layer.label}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-semibold text-ink-secondary">{layer.label}</span>
                    <span className="font-bold text-ink-primary">{layer.pct}%</span>
                  </div>
                  <div
                    className="h-2 overflow-hidden rounded-full"
                    style={{ background: "var(--app-card)" }}
                  >
                    <div
                      className="h-full origin-left rounded-full"
                      style={{
                        width: `${layer.pct}%`,
                        background: layer.color,
                      }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div
            className="flex-1 rounded-2xl border p-4 sm:p-5"
            style={{ borderColor: "var(--app-border)", background: "var(--app-elevated)" }}
          >
            <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-ink-muted">
              Automated Processing Loop
            </p>
            <ol className="mt-3 space-y-2.5">
              {PIPELINE_STAGES.map((stage) => {
                const stageStyle = {
                  borderColor: "var(--app-border)",
                  background: "var(--app-card)",
                  "--stage-delay": stage.delay,
                } as CSSProperties;

                return (
                  <li
                    key={stage.step}
                    className="telemetry-stage flex items-center gap-3 rounded-xl border px-3 py-2.5"
                    style={stageStyle}
                  >
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-accent-soft text-[11px] font-extrabold text-ink-primary">
                      {stage.step}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-ink-primary">{stage.title}</p>
                      <p className="truncate text-[11px] text-ink-muted">{stage.detail}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}

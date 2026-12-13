import type { Metadata } from "next";
import Link from "next/link";
import { FeatureIcon } from "@/components/brand-icon";
import { Reveal } from "@/components/reveal";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { ThemeToggle } from "@/components/theme-toggle";
import { sampleLeads } from "@/lib/sample-leads";
import { FEATURES, PLATFORMS, STEPS } from "@/lib/site-content";
import { initials, leadScore, verificationLabel } from "@/lib/lead-utils";

export const metadata: Metadata = {
  title: "LeadPulse AI — AI-Powered B2B Lead Generation Platform",
  description:
    "LeadPulse AI discovers, enriches, and verifies your ideal B2B prospects in real time, then auto-generates hyper-personalized AI outreach.",
  alternates: { canonical: "/" },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "LeadPulse AI",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  description:
    "AI-powered B2B lead generation: discover, enrich, verify, and reach out to prospects in real time.",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
};



function CheckIcon() {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0 text-emerald-400">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

const FEATURE_ICONS: Array<import("@/components/brand-icon").FeatureIconName> = [
  "RadarDiscovery",
  "VerifiedShield",
  "NovaCopilot",
  "LiveStreamBolt",
  "PipelineFunnel",
  "MultiPlatformSync",
];

export default function HomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <SiteHeader />
      <main id="main-content">
        <section className="relative overflow-hidden px-5 pb-20 pt-16 sm:px-8 sm:pt-24">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-[420px] h-[700px] w-[700px] -translate-x-1/2 rounded-full"
            style={{ background: "radial-gradient(circle, var(--accent-glow) 0%, transparent 70%)" }}
          />
          <div className="relative mx-auto max-w-5xl text-center">
            <p className="animate-page-in inline-flex flex-wrap items-center justify-center gap-2 rounded-full border px-4 py-2 text-[12px] font-bold uppercase tracking-[0.08em] text-accent" style={{ borderColor: "var(--app-border)", background: "var(--accent-soft)" }}>
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Real-Time AI · LinkedIn · Email Verification · Outreach Automation
            </p>
            <h1 className="mt-7 animate-page-in font-display text-[clamp(2.6rem,7vw,4.9rem)] font-black leading-[1.04] tracking-[-0.035em] text-ink-primary">
              AI-Powered B2B Lead
              <span className="block bg-gradient-to-r from-indigo-400 via-violet-400 to-brand-orange bg-clip-text text-transparent">
                Generation. Redefined.
              </span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl animate-page-in text-lg leading-relaxed text-ink-secondary">
              LeadPulse AI discovers, enriches, and verifies your ideal B2B prospects in real-time —
              then auto-generates hyper-personalized cold outreach that actually gets replies.
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
              <Link href="/dashboard" className="btn-primary !px-7 !py-3.5 !text-[15px]">
                <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
                  <polygon points="5 3 19 12 5 21 5 3" />
                </svg>
                Go to Dashboard
              </Link>
              <Link href="/features" className="btn-secondary !px-7 !py-3.5 !text-[15px]">
                Explore Features
                <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </Link>
              <ThemeToggle showLabel />
            </div>

            <div className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-[15px] text-ink-muted">
              {[
                ["24.8M+", "Verified Contacts"],
                ["99.4%", "Email Deliverability"],
                ["7", "Data Platforms"],
                ["GDPR", "Compliant"],
              ].map(([value, label]) => (
                <span key={label} className="inline-flex items-center gap-2">
                  <CheckIcon />
                  <strong className="font-bold text-ink-secondary">{value}</strong> {label}
                </span>
              ))}
            </div>

            <div
              aria-label="Product preview"
              className="mx-auto mt-14 max-w-4xl overflow-hidden rounded-[20px] border text-left shadow-lift"
              style={{ borderColor: "var(--app-border)", background: "#070b18" }}
            >
              <div className="flex items-center gap-2 border-b border-white/10 bg-[#0f1428] px-5 py-3.5">
                <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
                <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
                <span className="h-3 w-3 rounded-full bg-[#28c840]" />
                <span className="mx-2 flex-1 truncate rounded-md bg-white/5 px-3 py-1 text-center text-xs text-slate-400">
                  lead.codernest.cloud/dashboard
                </span>
              </div>
              <div className="grid gap-4 p-5 sm:grid-cols-[200px_1fr] sm:p-6">
                <div className="hidden space-y-2.5 rounded-xl border border-white/10 bg-white/[0.03] p-4 sm:block" aria-hidden="true">
                  {[100, 80, 70, 90, 65, 75].map((width, index) => (
                    <div key={index} className={`h-7 rounded-md ${index === 0 ? "bg-indigo-500/30" : "bg-white/5"}`} style={{ width: `${width}%` }} />
                  ))}
                </div>
                <ul className="space-y-3">
                  {sampleLeads.slice(0, 4).map((lead) => (
                    <li key={lead.id} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
                      <span
                        className="grid h-10 w-10 shrink-0 place-items-center rounded-[10px] text-xs font-extrabold text-white"
                        style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)" }}
                      >
                        {initials(lead.name)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-bold text-indigo-50">{lead.name}</span>
                        <span className="block truncate text-xs text-slate-400">
                          {lead.jobTitle} · {lead.company}
                        </span>
                      </span>
                      <span
                        className={`hidden rounded-full border px-2.5 py-1 text-[11px] font-bold sm:inline-flex ${
                          verificationLabel(lead) === "Verified"
                            ? "border-emerald-400/30 bg-emerald-400/15 text-emerald-300"
                            : "border-amber-400/30 bg-amber-400/15 text-amber-300"
                        }`}
                      >
                        {verificationLabel(lead)}
                      </span>
                      <span className="min-w-10 rounded-lg border border-indigo-400/30 bg-indigo-500/20 px-2 py-1 text-center text-xs font-extrabold text-indigo-200">
                        {leadScore(lead)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        <section aria-label="Platform statistics" className="border-y px-5 py-10 sm:px-8" style={{ borderColor: "var(--app-border)", background: "var(--app-surface)" }}>
          <div className="mx-auto grid max-w-5xl grid-cols-2 gap-8 text-center lg:grid-cols-4">
            {[
              ["24.8M+", "Verified B2B Contacts"],
              ["99.4%", "Email Deliverability Rate"],
              ["7", "Live Data Platforms"],
              ["<3s", "Real-Time Enrichment"],
            ].map(([value, label]) => (
              <Reveal key={label}>
                <p className="bg-gradient-to-r from-indigo-400 to-violet-400 bg-clip-text font-display text-4xl font-black tracking-tight text-transparent">
                  {value}
                </p>
                <p className="mt-1.5 text-sm text-ink-muted">{label}</p>
              </Reveal>
            ))}
          </div>
        </section>

        <section id="features" className="scroll-mt-24 px-5 py-24 sm:px-8">
          <div className="shell-container !px-0">
            <Reveal>
              <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-brand-orange">Core Capabilities</p>
              <h2 className="mt-3 max-w-2xl font-display text-4xl font-black tracking-tight text-ink-primary sm:text-5xl">
                Everything you need to close more deals
              </h2>
              <p className="mt-4 max-w-xl text-[17px] leading-relaxed text-ink-secondary">
                An end-to-end intelligence platform — from prospect discovery to verified contact delivery and AI-assisted outreach.
              </p>
            </Reveal>
            <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feature, index) => (
                <Reveal key={feature.title} delay={((index % 3) + 1) as 1 | 2 | 3}>
                  <article className="group relative h-full overflow-hidden rounded-3xl border p-7 transition duration-300 hover:-translate-y-1 hover:shadow-lift" style={{ borderColor: "var(--app-border)", background: "var(--app-card)" }}>
                    <div className="mb-5 grid h-12 w-12 place-items-center rounded-2xl border" style={{ borderColor: "var(--app-border)", background: "var(--app-elevated)" }}>
                      <FeatureIcon name={FEATURE_ICONS[index]} className="h-7 w-7" />
                    </div>
                    <h3 className="font-display text-lg font-extrabold text-ink-primary">{feature.title}</h3>
                    <p className="mt-2.5 leading-relaxed text-ink-secondary">{feature.desc}</p>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section id="how-it-works" className="scroll-mt-24 border-y px-5 py-24 sm:px-8" style={{ borderColor: "var(--app-border)", background: "var(--app-surface)" }}>
          <div className="shell-container !px-0 text-center">
            <Reveal>
              <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-brand-orange">How It Works</p>
              <h2 className="mx-auto mt-3 max-w-2xl font-display text-4xl font-black tracking-tight text-ink-primary sm:text-5xl">
                From keyword to verified lead in 3 steps
              </h2>
            </Reveal>
            <div className="relative mt-14 grid gap-10 md:grid-cols-3">
              <div aria-hidden="true" className="absolute left-[16%] right-[16%] top-7 hidden h-px bg-gradient-to-r from-transparent via-accent to-transparent md:block" />
              {STEPS.map((step, index) => (
                <Reveal key={step.title} delay={((index % 3) + 1) as 1 | 2 | 3}>
                  <div className="relative px-4">
                    <p className="relative z-10 mx-auto grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-accent to-violet-600 font-display text-xl font-black text-white shadow-glow">
                      {index + 1}
                    </p>
                    <h3 className="mt-5 font-display text-lg font-extrabold text-ink-primary">{step.title}</h3>
                    <p className="mx-auto mt-2 max-w-sm leading-relaxed text-ink-secondary">{step.desc}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section id="platforms" className="scroll-mt-24 px-5 py-24 text-center sm:px-8">
          <div className="shell-container !px-0">
            <Reveal>
              <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-brand-orange">Platforms & Integrations</p>
              <h2 className="mx-auto mt-3 max-w-2xl font-display text-4xl font-black tracking-tight text-ink-primary sm:text-5xl">
                Connected to every data source you need
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-[17px] leading-relaxed text-ink-secondary">
                One platform to rule them all. Connect your preferred data providers and let LeadPulse AI orchestrate everything.
              </p>
            </Reveal>
            <Reveal delay={2}>
              <ul className="mt-10 flex flex-wrap items-center justify-center gap-3">
                {PLATFORMS.map(([name, color]) => (
                  <li key={name} className="chip !px-4 !py-2 !text-[13px] transition hover:-translate-y-0.5 hover:text-ink-primary">
                    <span className="h-2 w-2 rounded-full" style={{ background: color }} />
                    {name}
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </section>

        <section className="px-5 pb-24 sm:px-8">
          <Reveal>
            <div
              className="mx-auto max-w-3xl rounded-[28px] border px-8 py-14 text-center shadow-lift"
              style={{ borderColor: "rgba(99,102,241,.3)", background: "var(--app-card-solid)" }}
            >
              <h2 className="font-display text-4xl font-black tracking-tight text-ink-primary sm:text-5xl">Ready to supercharge your pipeline?</h2>
              <p className="mx-auto mt-4 max-w-xl text-lg text-ink-secondary">
                Launch the dashboard and run your first real-time AI scan — start with your workspace in minutes.
              </p>
              <Link href="/dashboard" className="btn-primary mt-8 !px-8 !py-4 !text-base">
                <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
                  <polygon points="5 3 19 12 5 21 5 3" />
                </svg>
                Go to Dashboard
              </Link>
            </div>
          </Reveal>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

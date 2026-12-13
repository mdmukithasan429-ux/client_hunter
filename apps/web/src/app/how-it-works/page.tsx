import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/page-shell";
import { Reveal } from "@/components/reveal";
import { STEPS } from "@/lib/site-content";

export const metadata: Metadata = {
  title: "How It Works",
  description: "Define your ICP, let AI enrich and verify prospects across platforms, then export or launch outreach — in three steps.",
  alternates: { canonical: "/how-it-works" },
  keywords: [
    "how B2B lead generation works",
    "ICP targeting tool",
    "lead enrichment workflow",
    "verified leads in 3 steps",
    "ideal customer profile finder",
  ],
};

const DETAILS = [
  ["ICP filters", "Job title, seniority, industry, company size, geography and intent categories (hiring, funding, tech expansion, product launch)."],
  ["Live discovery", "Multi-platform search via compliant providers with duplicate exclusion, so repeat scans surface fresh prospects."],
  ["Verification", "MX checks, SMTP handshake and deliverability scoring classify every email as verified, catch-all or invalid before export."],
  ["Scoring", "Intent signals, seniority and firmographics combine into a 0–100 score so reps work the hottest accounts first."],
  ["Pipeline", "Save prospects into a kanban board (Discovered → Qualified → Contacted → Won) with notes, stages and dossier view."],
  ["Outreach", "Generate personalized email, LinkedIn DM or SMS drafts per prospect, copy them into your sequencer or CRM, and export CSV."],
];

export default function HowItWorksPage() {
  return (
    <PageShell
      eyebrow="How It Works"
      title="From keyword to verified lead in 3 steps"
      description="No scraping risk, no stale lists. ClientHunter orchestrates compliant providers, verification and scoring into one fast workflow."
    >
      <div className="relative grid gap-10 text-center md:grid-cols-3">
        <div aria-hidden="true" className="absolute left-[16%] right-[16%] top-7 hidden h-px bg-gradient-to-r from-transparent via-accent to-transparent md:block" />
        {STEPS.map((step, index) => (
          <Reveal key={step.title} delay={((index % 3) + 1) as 1 | 2 | 3}>
            <div className="relative px-4">
              <p className="relative z-10 mx-auto grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-accent to-violet-600 font-display text-xl font-black text-white shadow-glow">
                {index + 1}
              </p>
              <h2 className="mt-5 font-display text-xl font-extrabold text-ink-primary">{step.title}</h2>
              <p className="mx-auto mt-2 max-w-sm leading-relaxed text-ink-secondary">{step.desc}</p>
            </div>
          </Reveal>
        ))}
      </div>

      <div className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {DETAILS.map(([title, desc], index) => (
          <Reveal key={title} delay={((index % 3) + 1) as 1 | 2 | 3}>
            <article className="h-full rounded-3xl border p-6" style={{ borderColor: "var(--app-border)", background: "var(--app-card)" }}>
              <h3 className="font-display text-lg font-extrabold text-ink-primary">{title}</h3>
              <p className="mt-2 leading-relaxed text-ink-secondary">{desc}</p>
            </article>
          </Reveal>
        ))}
      </div>

      <Reveal className="mt-14 text-center">
        <Link href="/dashboard" className="btn-primary !px-7 !py-3.5">
          Run your first scan
        </Link>
      </Reveal>
    </PageShell>
  );
}

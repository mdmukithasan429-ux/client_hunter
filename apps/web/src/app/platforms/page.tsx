import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/page-shell";
import { Reveal } from "@/components/reveal";
import { PLATFORMS } from "@/lib/site-content";

export const metadata: Metadata = {
  title: "Platforms & Integrations",
  description: "Discover prospects across LinkedIn, X, Upwork, Apollo, Crunchbase and custom domains with one ClientHunter AI enrichment workflow.",
  alternates: { canonical: "/platforms" },
  keywords: [
    "LinkedIn lead finder",
    "Apollo alternative",
    "People Data Labs integration",
    "multi-platform lead discovery",
    "B2B data providers",
    "CRM lead export",
  ],
};

const DESCRIPTIONS: Record<string, string> = {
  "LinkedIn (Nubela)": "Compliant, real-time prospect profiles via the official Nubela API — no browser scraping or IP-ban risk.",
  "Apollo.io": "B2B contact and company enrichment with sequencing-ready emails.",
  "People Data Labs": "Person and company enrichment datasets for firmographic and technographic targeting.",
  "Hunter.io": "Domain search and email finder for verified contact discovery.",
  "Clearbit": "Real-time company enrichment and intent data for account scoring.",
  "ZoomInfo": "Deep B2B contact intelligence for enterprise target accounts.",
  "Salesforce CRM": "Sync qualified leads as contacts and accounts; keep pipeline stages aligned.",
  "HubSpot CRM": "Create contacts and deals from saved prospects and route them into workflows.",
};

export default function PlatformsPage() {
  return (
    <PageShell
      eyebrow="Platforms & Integrations"
      title="Connected to every data source you need"
      description="One platform to rule them all. Connect your preferred data providers and let ClientHunter AI orchestrate enrichment, verification and outreach."
    >
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {PLATFORMS.map(([name, color], index) => (
          <Reveal key={name} delay={((index % 3) + 1) as 1 | 2 | 3}>
            <article className="h-full rounded-3xl border p-6 transition duration-300 hover:-translate-y-1 hover:shadow-lift" style={{ borderColor: "var(--app-border)", background: "var(--app-card)" }}>
              <span className="inline-block h-3 w-3 rounded-full" style={{ background: color }} aria-hidden="true" />
              <h2 className="mt-4 font-display text-lg font-extrabold text-ink-primary">{name}</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-secondary">{DESCRIPTIONS[name]}</p>
            </article>
          </Reveal>
        ))}
      </div>
      <Reveal className="mt-14 text-center">
        <p className="text-ink-secondary">Manage connections anytime from the dashboard Integrations hub.</p>
        <Link href="/dashboard" className="btn-primary mt-5 !px-7 !py-3.5">
          Open Integrations Hub
        </Link>
      </Reveal>
    </PageShell>
  );
}

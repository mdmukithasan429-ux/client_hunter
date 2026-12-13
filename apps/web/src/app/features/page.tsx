import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/page-shell";
import { FeatureIcon } from "@/components/brand-icon";
import { Reveal } from "@/components/reveal";
import { FEATURES } from "@/lib/site-content";

export const metadata: Metadata = {
  title: "Features",
  description: "Real-time LinkedIn discovery, triple-layer email verification, AI intent scoring, personalized outreach, async pipeline and analytics.",
  alternates: { canonical: "/features" },
  keywords: [
    "lead generation features",
    "email verification tool",
    "AI intent scoring",
    "LinkedIn lead finder",
    "sales pipeline tracker",
    "B2B prospecting features",
    "lead enrichment features",
  ],
};

const FEATURE_ICONS: Array<import("@/components/brand-icon").FeatureIconName> = [
  "RadarDiscovery",
  "VerifiedShield",
  "NovaCopilot",
  "LiveStreamBolt",
  "PipelineFunnel",
  "MultiPlatformSync",
];

export default function FeaturesPage() {
  return (
    <PageShell
      eyebrow="Features"
      title="Everything you need to close more deals"
      description="An end-to-end intelligence platform — from prospect discovery to verified contact delivery and AI-assisted outreach."
    >
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((feature, index) => (
          <Reveal key={feature.title} delay={((index % 3) + 1) as 1 | 2 | 3}>
            <article className="h-full rounded-3xl border p-7 transition duration-300 hover:-translate-y-1 hover:shadow-lift" style={{ borderColor: "var(--app-border)", background: "var(--app-card)" }}>
              <div className="mb-5 grid h-12 w-12 place-items-center rounded-2xl border" style={{ borderColor: "var(--app-border)", background: "var(--app-elevated)" }}>
                <FeatureIcon name={FEATURE_ICONS[index]} className="h-7 w-7" />
              </div>
              <h2 className="font-display text-lg font-extrabold text-ink-primary">{feature.title}</h2>
              <p className="mt-2.5 leading-relaxed text-ink-secondary">{feature.desc}</p>
            </article>
          </Reveal>
        ))}
      </div>
      <Reveal className="mt-14 text-center">
        <Link href="/dashboard" className="btn-primary !px-7 !py-3.5">
          Try it in the dashboard
        </Link>
      </Reveal>
    </PageShell>
  );
}

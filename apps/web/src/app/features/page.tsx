import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/page-shell";
import { Reveal } from "@/components/reveal";
import { FEATURES } from "@/lib/site-content";

export const metadata: Metadata = {
  title: "Features",
  description: "Real-time LinkedIn discovery, triple-layer email verification, AI intent scoring, personalized outreach, async pipeline and analytics.",
  alternates: { canonical: "/features" },
  keywords: ["lead generation features", "email verification", "AI intent scoring", "LinkedIn scraping", "sales pipeline"],
};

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
              <div className="mb-5 grid h-12 w-12 place-items-center rounded-2xl" style={{ background: feature.bg, color: feature.color }}>
                <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
                  <path d={feature.path} />
                </svg>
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

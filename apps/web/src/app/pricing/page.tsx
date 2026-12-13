import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/page-shell";
import { Reveal } from "@/components/reveal";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Start free with ClientHunter AI, upgrade to PRO for unlimited searches, triple-layer verification and AI outreach. Pay with bKash or Nagad.",
  alternates: { canonical: "/pricing" },
  keywords: [
    "lead generation pricing",
    "free B2B lead finder plan",
    "PRO subscription lead software",
    "pay with bKash Nagad software",
    "affordable lead generation tool",
    "email verification pricing",
  ],
};

const PLANS = [
  {
    name: "Free Plan",
    amount: "$0",
    period: "/month",
    note: "Free forever — no card required",
    features: ["50 lead searches per day", "Basic email verification", "1 data platform", "CSV export", "Community support"],
    cta: "Start Free",
    href: "/signup",
    featured: false,
  },
  {
    name: "PRO Subscription",
    amount: "$9",
    period: "/month",
    note: "Billed ৳999/month via bKash or Nagad",
    features: ["Unlimited lead searches", "Triple-layer email verification (MX + SMTP)", "All data platforms", "AI intent scoring & outreach", "Pipeline & analytics", "Priority support"],
    cta: "Upgrade to PRO",
    href: "/dashboard?tab=subscription",
    featured: true,
  },
];

const FAQS = [
  ["How do I pay?", "Pay with bKash or Nagad, then submit your Transaction ID in the dashboard. An admin verifies the payment and activates PRO for 30 days."],
  ["When does my plan expire?", "Your status page shows the exact expiry date and remaining days. Expired PRO accounts automatically return to FREE features."],
  ["Can I cancel anytime?", "Yes — plans are monthly with no lock-in. Your leads and saved pipeline stay in your workspace on the FREE plan."],
];

export default function PricingPage() {
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map(([question, answer]) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <PageShell
      eyebrow="Pricing"
      title="Simple pricing, serious pipeline"
      description="Start free. Upgrade when you need unlimited discovery, triple-layer verification and AI outreach."
    >
      <div className="mx-auto grid max-w-4xl gap-5 lg:grid-cols-2">
        {PLANS.map((plan, index) => (
          <Reveal key={plan.name} delay={((index % 2) + 1) as 1 | 2}>
            <article
              className={`flex h-full flex-col rounded-[28px] border p-8 ${plan.featured ? "shadow-glow" : ""}`}
              style={{
                borderColor: plan.featured ? "rgba(244,123,53,.45)" : "var(--app-border)",
                background: plan.featured ? "linear-gradient(160deg, rgba(244,123,53,.10), var(--app-card-solid))" : "var(--app-card-solid)",
              }}
            >
              <h2 className="font-display text-xl font-extrabold text-ink-primary">{plan.name}</h2>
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
              <Link href={plan.href} className={`${plan.featured ? "btn-primary" : "btn-secondary"} mt-8 w-full`}>
                {plan.cta}
              </Link>
            </article>
          </Reveal>
        ))}
      </div>

      <div className="mx-auto mt-16 max-w-3xl">
        <Reveal>
          <h2 className="text-center font-display text-3xl font-black tracking-tight text-ink-primary">Frequently asked questions</h2>
        </Reveal>
        <div className="mt-8 space-y-4">
          {FAQS.map(([question, answer], index) => (
            <Reveal key={question} delay={((index % 3) + 1) as 1 | 2 | 3}>
              <article className="rounded-2xl border p-6" style={{ borderColor: "var(--app-border)", background: "var(--app-card)" }}>
                <h3 className="font-display text-lg font-extrabold text-ink-primary">{question}</h3>
                <p className="mt-2 leading-relaxed text-ink-secondary">{answer}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
      </PageShell>
    </>
  );
}

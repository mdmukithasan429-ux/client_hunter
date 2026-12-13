import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The terms governing use of the ClientHunter AI platform, subscriptions and acceptable use.",
  alternates: { canonical: "/terms" },
  keywords: ["terms of service", "subscription terms"],
};

const SECTIONS = [
  ["Service", "ClientHunter AI provides B2B lead discovery, enrichment, email verification, pipeline management and AI-assisted outreach tooling. Features depend on third-party data providers and may vary by plan."],
  ["Accounts", "You are responsible for your credentials and workspace activity. Provide accurate registration details and keep your password confidential."],
  ["Subscriptions & payments", "PRO plans are billed monthly via bKash, Nagad or a payment gateway. Access activates after manual Transaction ID verification (typically within one business day) and lasts 30 days. Expired plans revert to FREE limits without deleting workspace data."],
  ["Acceptable use", "Do not use the platform for spam, unlawful purposes, or to violate the terms of upstream data providers. Verify consent and applicable marketing laws before sending outreach."],
  ["Availability", "The service is provided “as is”. We may change features, limits or pricing with notice; paid periods already activated remain valid until their expiry date."],
];

export default function TermsPage() {
  return (
    <PageShell eyebrow="Legal" title="Terms of Service" description="Last updated: December 2026. By using ClientHunter AI you agree to these terms.">
      <div className="mx-auto max-w-3xl space-y-8 text-left">
        {SECTIONS.map(([title, body]) => (
          <section key={title}>
            <h2 className="font-display text-xl font-extrabold text-ink-primary">{title}</h2>
            <p className="mt-2 leading-relaxed text-ink-secondary">{body}</p>
          </section>
        ))}
      </div>
    </PageShell>
  );
}

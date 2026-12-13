import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How ClientHunter AI collects, uses, and protects workspace and lead data.",
  alternates: { canonical: "/privacy" },
  keywords: ["privacy policy", "data protection"],
};

const SECTIONS = [
  ["Data we collect", "Account details (name, email), workspace activity (searches, saved leads, pipeline stages, notes), and subscription records (plan, payment method, transaction ID). Passwords are stored only as bcrypt hashes; sessions use HTTP-only cookies (same-origin) or a tab-scoped session token (cross-origin deployments)."],
  ["How we use data", "To provide discovery, enrichment, verification and outreach features; to process subscription requests; and to improve data quality and security. Lead data is processed only as instructed by your workspace workflow."],
  ["Sharing", "We do not sell personal data. Data is shared only with the enrichment/verification providers required to fulfill a scan and with payment verification for subscriptions."],
  ["Retention & security", "Workspace data is retained while your account is active. Access is protected by authenticated sessions, hashed passwords and transport encryption in production. You may request deletion of your account data at any time."],
  ["Your choices", "Export your leads to CSV at any time, sign out to clear the session, and contact support to correct or delete personal data."],
];

export default function PrivacyPage() {
  return (
    <PageShell eyebrow="Legal" title="Privacy Policy" description="Last updated: December 2026. This page summarizes how ClientHunter AI handles data across the web app, mobile app and API.">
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

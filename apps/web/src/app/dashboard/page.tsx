import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardClient } from "./dashboard-client";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Discover, verify, and manage B2B leads with LeadPulse AI.",
  alternates: { canonical: "/dashboard" },
  robots: { index: false, follow: false },
};

function DashboardFallback() {
  return (
    <div className="shell-container py-10" aria-busy="true" aria-label="Loading dashboard">
      <div className="glass-panel h-40 animate-pulse p-6">
        <div className="h-5 w-48 rounded bg-accent-soft" />
        <div className="mt-5 h-11 rounded-xl bg-accent-soft" />
        <div className="mt-4 h-11 w-2/3 rounded-xl bg-accent-soft" />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardFallback />}>
      <DashboardClient />
    </Suspense>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { sampleLeads } from "@/lib/sample-leads";
import type { Lead } from "@/lib/types";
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

interface InitialLeads {
  leads: Lead[];
  source: "api" | "sample";
}

async function loadInitialLeads(): Promise<InitialLeads> {
  const configured =
    process.env.API_BASE_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001/api/v1";
  const base = configured.replace(/\/+$/, "").replace(/\/api\/v\d+$/i, "") + "/api/v1";
  try {
    const response = await fetch(`${base}/leads?limit=100`, { cache: "no-store" });
    if (!response.ok) throw new Error(`Leads request failed (${response.status})`);
    const json = (await response.json()) as { data?: Lead[] | { data?: Lead[] } };
    const leads = Array.isArray(json.data)
      ? json.data
      : Array.isArray(json.data?.data)
        ? json.data.data
        : [];
    if (leads.length > 0) return { leads, source: "api" };
  } catch {
    // API unreachable at render time — client will retry live data on mount.
  }
  return { leads: sampleLeads, source: "sample" };
}

export default async function DashboardPage() {
  const initial = await loadInitialLeads();
  return (
    <Suspense fallback={<DashboardFallback />}>
      <DashboardClient initialLeads={initial.leads} initialSource={initial.source} />
    </Suspense>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { sampleLeads } from "@/lib/sample-leads";
import type { Lead } from "@/lib/types";
import { DashboardClient } from "./dashboard-client";
import { ensureDbConnected, prisma } from "../../../../backend/src/config/db";
import { verifyToken } from "../../../../backend/src/utils/jwt";
import { env } from "../../../../backend/src/config/env";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Discover, verify, and manage B2B leads with ClientHunter AI.",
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
  const configured = process.env.API_BASE_URL || process.env.NEXT_PUBLIC_API_URL;
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;

  if (configured) {
    const base = configured.replace(/\/+$/, "").replace(/\/api\/v\d+$/i, "") + "/api/v1";
    try {
      const response = await fetch(`${base}/leads?limit=100`, {
        cache: "no-store",
        headers: token ? { Cookie: `token=${token}` } : undefined,
        signal: AbortSignal.timeout(2500),
      });
      if (!response.ok) throw new Error(`Leads request failed (${response.status})`);
      const json = (await response.json()) as { data?: Lead[] | { data?: Lead[] } };
      const leads = Array.isArray(json.data)
        ? json.data
        : Array.isArray(json.data?.data)
          ? json.data.data
          : [];
      if (leads.length > 0) return { leads, source: "api" };
    } catch {
      // External API unreachable at render time — fall through to direct DB or sample leads.
    }
  }

  if (process.env.NEON_POSTGRES_PRISMA_URL || process.env.NEON_DATABASE_URL || process.env.DATABASE_URL) {
    try {
      const connected = await ensureDbConnected();
      if (connected) {
        let userFilter: { userId: string } | undefined;
        if (token) {
          try {
            const claims = verifyToken(token);
            const dbUser = await prisma.user.findUnique({
              where: { id: claims.sub },
              select: { id: true, email: true, isAdmin: true },
            });
            const strictAdmin = Boolean(
              dbUser && (dbUser.isAdmin || env.ADMIN_EMAILS.includes(dbUser.email.toLowerCase())),
            );
            if (dbUser && !strictAdmin) {
              userFilter = { userId: dbUser.id };
            }
          } catch {
            // Invalid/expired token — fall back to unscoped preview leads if any.
          }
        }
        const rows = await prisma.lead.findMany({
          where: userFilter,
          take: 100,
          orderBy: { createdAt: "desc" },
        });
        if (rows.length > 0) {
          const leads: Lead[] = rows.map((row) => ({
            ...row,
            createdAt: row.createdAt.toISOString(),
          }));
          return { leads, source: "api" };
        }
      }
    } catch {
      // Database unreachable at render time — client will retry on mount.
    }
  }

  if (!configured) {
    try {
      const response = await fetch("http://localhost:5001/api/v1/leads?limit=100", {
        cache: "no-store",
        headers: token ? { Cookie: `token=${token}` } : undefined,
        signal: AbortSignal.timeout(2500),
      });
      if (response.ok) {
        const json = (await response.json()) as { data?: Lead[] | { data?: Lead[] } };
        const leads = Array.isArray(json.data)
          ? json.data
          : Array.isArray(json.data?.data)
            ? json.data.data
            : [];
        if (leads.length > 0) return { leads, source: "api" };
      }
    } catch {
      // Local API not running — fall back to sample workspace leads.
    }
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

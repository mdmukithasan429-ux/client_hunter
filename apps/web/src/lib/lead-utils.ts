import type { Lead, PipelineStage } from "./types";

const AVATAR_COLORS = ["#6366F1", "#EC4899", "#06B6D4", "#F59E0B", "#10B981", "#8B5CF6"];

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "?";
}

export function avatarColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

export function leadScore(lead: Lead): number {
  if (typeof lead.confidence === "number" && lead.confidence > 0) {
    return Math.round(lead.confidence <= 1 ? lead.confidence * 100 : lead.confidence);
  }
  let hash = 0;
  const seed = lead.id || lead.name || lead.email || "";
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return 72 + (hash % 27);
}

export function normalizeStage(lead: Lead): PipelineStage {
  const stage = String(lead.pipelineStage ?? "").toLowerCase();
  if (["qualified", "opportunity"].includes(stage)) return "qualified";
  if (["contacted", "engaged", "outreach"].includes(stage)) return "contacted";
  if (["won", "customer", "closed"].includes(stage)) return "won";
  return "discovered";
}

export function stageLabel(stage: PipelineStage): string {
  return {
    discovered: "Discovered",
    qualified: "Qualified",
    contacted: "Contacted",
    won: "Won",
  }[stage];
}

export function verificationLabel(lead: Lead): string {
  const status = String(lead.verificationStatus ?? "").toUpperCase();
  if (status === "VERIFIED") return "Verified";
  if (status === "CATCH_ALL") return "Catch-all";
  if (status === "INVALID") return "Invalid";
  return status || "Unknown";
}

export function leadTags(lead: Lead): string[] {
  const tags: string[] = [];
  const seniority = String(lead.seniority ?? "").toLowerCase();
  const category = String(lead.intentCategory ?? "").toLowerCase();

  if (/c-level|chief|founder|owner|vp|director|head/.test(seniority) || /founder/.test(category)) {
    tags.push("#DecisionMaker");
  }
  if (category.includes("hiring")) tags.push("#FastHiring");
  if (category.includes("tech")) tags.push("#TechFounder");
  if (category.includes("fund")) tags.push("#SeriesA");
  if (/enterprise|500\+/.test(String(lead.companySize ?? ""))) tags.push("#Enterprise");
  if (lead.industry && !tags.some((tag) => tag === `#${lead.industry}`)) {
    tags.push(`#${String(lead.industry).replace(/\s+/g, "")}`);
  }
  return Array.from(new Set(tags)).slice(0, 3);
}

/** Display helper: long scraper-derived company strings are sentence fragments — show the first few words. */
export function shortCompany(company: string): string {
  const words = company.trim().split(/\s+/).filter(Boolean);
  if (words.length <= 4) return company.trim();
  return `${words.slice(0, 4).join(" ")}…`;
}

/** Scraped profile URLs are sometimes relative ("/in/jane-doe") — normalize to absolute LinkedIn URLs. */
export function profileUrl(lead: Lead): string {
  const raw = lead.linkedinUrl?.trim() ?? "";
  if (!raw) return "https://www.linkedin.com/search/results/people/";
  if (/^https?:\/\//i.test(raw)) return raw;
  if (raw.startsWith("/in/")) return `https://www.linkedin.com${raw}`;
  if (raw.toLowerCase().startsWith("www.")) return `https://${raw}`;
  return "https://www.linkedin.com/search/results/people/";
}

export function searchLead(lead: Lead, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  const haystack = [
    lead.name,
    lead.jobTitle,
    lead.company,
    lead.email,
    lead.domain,
    lead.industry,
    lead.location,
    lead.sourcePlatform,
    lead.intentSignal,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return haystack.includes(needle);
}

export function toCsv(leads: Lead[]): string {
  const headers = [
    "Name",
    "Title",
    "Company",
    "Email",
    "Phone",
    "Location",
    "Industry",
    "Company Size",
    "Domain",
    "Source",
    "Verification",
    "Score",
    "LinkedIn",
  ];
  const escape = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;
  const rows = leads.map((lead) =>
    [
      lead.name,
      lead.jobTitle,
      lead.company,
      lead.email,
      lead.phone,
      lead.location,
      lead.industry,
      lead.companySize,
      lead.domain,
      lead.sourcePlatform,
      verificationLabel(lead),
      leadScore(lead),
      lead.linkedinUrl,
    ]
      .map(escape)
      .join(","),
  );
  return [headers.map(escape).join(","), ...rows].join("\n");
}

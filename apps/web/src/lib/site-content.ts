export interface FeatureItem {
  title: string;
  desc: string;
  bg: string;
  color: string;
  path: string;
}

export const FEATURES = [
  {
    title: "Real-Time LinkedIn Scraping",
    desc: "Safely fetch live prospect data via the official Nubela API. No IP bans, no scraping risks — just clean, real-time B2B data with timeout controls.",
    bg: "rgba(99,102,241,0.16)",
    color: "#818CF8",
    path: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-4.35-4.35",
  },
  {
    title: "Triple-Layer Email Verification",
    desc: "MX record check to SMTP handshake to deliverability scoring. Every email is verified before it reaches your CRM. 99.4% accuracy guaranteed.",
    bg: "rgba(16,185,129,0.16)",
    color: "#34D399",
    path: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zM9 12l2 2 4-4",
  },
  {
    title: "AI Intent Scoring",
    desc: "Proprietary AI models score every prospect on a 0–100 scale based on funding signals, hiring patterns, and tech stack changes.",
    bg: "rgba(244,123,53,0.16)",
    color: "#F47B35",
    path: "M13 2 3 14h9l-1 8 10-12h-9l1-8z",
  },
  {
    title: "Hyper-Personalized Outreach",
    desc: "Auto-generate cold email, LinkedIn DM, and SMS sequences using Gemini AI — tailored to each prospect's company, role, and intent signal.",
    bg: "rgba(236,72,153,0.16)",
    color: "#F472B6",
    path: "M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5z",
  },
  {
    title: "BullMQ Async Pipeline",
    desc: "Every scan runs as a fault-tolerant background job with exponential backoff, concurrency limits, and real-time SSE progress streaming.",
    bg: "rgba(6,182,212,0.16)",
    color: "#22D3EE",
    path: "M6 3v6a4 4 0 0 0 4 4h4a4 4 0 0 1 4 4v4M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  },
  {
    title: "Kanban Pipeline & Analytics",
    desc: "Drag-and-drop pipeline board, funnel analytics, industry breakdowns, and platform attribution — all in one premium dashboard.",
    bg: "rgba(139,92,246,0.16)",
    color: "#A78BFA",
    path: "M18 20V10M12 20V4M6 20v-6",
  },
];

export const PLATFORMS = [
  ["LinkedIn (Nubela)", "#0077B5"],
  ["Apollo.io", "#8B5CF6"],
  ["People Data Labs", "#06B6D4"],
  ["Hunter.io", "#F59E0B"],
  ["Clearbit", "#10B981"],
  ["ZoomInfo", "#EC4899"],
  ["Salesforce CRM", "#6366F1"],
  ["HubSpot CRM", "#F43F5E"],
] as const;

export const STEPS = [
  {
    title: "Define Your ICP",
    desc: "Enter job title, industry, company size, location, and intent signals. Our AI refines your Ideal Customer Profile.",
  },
  {
    title: "AI Enriches & Verifies",
    desc: "Real-time data from Nubela, Apollo, and PDL. Emails verified via SMTP. Intent scored. All in under 3 seconds per lead.",
  },
  {
    title: "Export & Outreach",
    desc: "Download as CSV, sync to your CRM, or launch AI-assisted outreach sequences directly from the dashboard.",
  },
];


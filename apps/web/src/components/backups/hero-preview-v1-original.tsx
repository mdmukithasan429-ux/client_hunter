import { sampleLeads } from "@/lib/sample-leads";
import { initials, leadScore, verificationLabel } from "@/lib/lead-utils";

/**
 * Backup ID: hero-preview-v1-original
 * Saved before customizing the Home Hero preview block so the original
 * dashboard mockup card can be restored cleanly at any time.
 */
export function HeroPreviewV1Original() {
  return (
    <div
      aria-label="Product preview"
      className="mx-auto mt-14 max-w-4xl overflow-hidden rounded-[20px] border text-left shadow-lift"
      style={{ borderColor: "var(--app-border)", background: "#070b18" }}
    >
      <div className="flex items-center gap-2 border-b border-white/10 bg-[#0f1428] px-5 py-3.5">
        <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
        <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
        <span className="h-3 w-3 rounded-full bg-[#28c840]" />
        <span className="mx-2 flex-1 truncate rounded-md bg-white/5 px-3 py-1 text-center text-xs text-slate-400">
          lead.codernest.cloud/dashboard
        </span>
      </div>
      <div className="grid gap-4 p-5 sm:grid-cols-[200px_1fr] sm:p-6">
        <div className="hidden space-y-2.5 rounded-xl border border-white/10 bg-white/[0.03] p-4 sm:block" aria-hidden="true">
          {[100, 80, 70, 90, 65, 75].map((width, index) => (
            <div key={index} className={`h-7 rounded-md ${index === 0 ? "bg-indigo-500/30" : "bg-white/5"}`} style={{ width: `${width}%` }} />
          ))}
        </div>
        <ul className="space-y-3">
          {sampleLeads.slice(0, 4).map((lead) => (
            <li key={lead.id} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
              <span
                className="grid h-10 w-10 shrink-0 place-items-center rounded-[10px] text-xs font-extrabold text-white"
                style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)" }}
              >
                {initials(lead.name)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold text-indigo-50">{lead.name}</span>
                <span className="block truncate text-xs text-slate-400">
                  {lead.jobTitle} · {lead.company}
                </span>
              </span>
              <span
                className={`hidden rounded-full border px-2.5 py-1 text-[11px] font-bold sm:inline-flex ${
                  verificationLabel(lead) === "Verified"
                    ? "border-emerald-400/30 bg-emerald-400/15 text-emerald-300"
                    : "border-amber-400/30 bg-amber-400/15 text-amber-300"
                }`}
              >
                {verificationLabel(lead)}
              </span>
              <span className="min-w-10 rounded-lg border border-indigo-400/30 bg-indigo-500/20 px-2 py-1 text-center text-xs font-extrabold text-indigo-200">
                {leadScore(lead)}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

import { LeadPulseIcon } from "./brand-icon";

export function BrandMark({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return <LeadPulseIcon size={36} animated={false} />;
  }

  return (
    <span className="inline-flex min-w-0 items-center gap-2.5">
      <LeadPulseIcon size={38} animated={false} />
      <span className="flex min-w-0 items-center gap-2">
        <span className="whitespace-nowrap font-display text-[18px] font-extrabold tracking-tight text-ink-primary">
          Client<span className="text-brand-orange">Hunter</span>
        </span>
        <span className="rounded-md bg-gradient-to-br from-[#6366F1] to-[#8B5CF6] px-1.5 py-0.5 text-[10px] font-extrabold tracking-wider text-white shadow-sm">
          AI
        </span>
      </span>
    </span>
  );
}

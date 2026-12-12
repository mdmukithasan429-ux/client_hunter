export function BoltIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
    </svg>
  );
}

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-2.5">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-accent to-violet-600 text-white shadow-glow">
        <BoltIcon className="h-[18px] w-[18px]" />
      </span>
      {!compact && (
        <span className="flex min-w-0 items-center gap-2">
          <span className="whitespace-nowrap font-display text-[17px] font-extrabold tracking-tight text-ink-primary">
            LeadPulse <span className="text-brand-orange">AI</span>
          </span>
          <span className="hidden rounded-md border border-brand-orange/40 bg-brand-orange/10 px-1.5 py-0.5 text-[10px] font-extrabold tracking-[0.08em] text-brand-orange sm:inline-flex">
            PRO
          </span>
        </span>
      )}
    </span>
  );
}

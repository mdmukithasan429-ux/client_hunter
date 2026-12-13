import Link from "next/link";
import { BrandMark } from "./brand";

export function SiteFooter() {
  return (
    <footer className="border-t" style={{ borderColor: "var(--app-border)" }}>
      <div className="shell-container flex flex-col items-center justify-between gap-4 py-8 text-sm text-ink-muted md:flex-row">
        <BrandMark compact />
        <p>© 2026 ClientHunter AI — Enterprise B2B Lead Intelligence · Built for B2B growth teams</p>
        <nav aria-label="Footer" className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 font-semibold">
          <Link href="/dashboard" className="transition hover:text-brand-orange">
            Dashboard
          </Link>
          <Link href="/pricing" className="transition hover:text-brand-orange">
            Pricing
          </Link>
          <Link href="/signin" className="transition hover:text-brand-orange">
            Sign In
          </Link>
          <Link href="/signup" className="transition hover:text-brand-orange">
            Sign Up
          </Link>
          <Link href="/privacy" className="transition hover:text-brand-orange">
            Privacy
          </Link>
          <Link href="/terms" className="transition hover:text-brand-orange">
            Terms
          </Link>
        </nav>
      </div>
    </footer>
  );
}

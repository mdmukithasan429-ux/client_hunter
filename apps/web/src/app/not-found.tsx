import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" className="shell-container flex min-h-[70vh] flex-col items-center justify-center py-24 text-center">
        <p className="animate-page-in font-display text-7xl font-black tracking-tight text-brand-orange sm:text-8xl">404</p>
        <h1 className="mt-4 font-display text-3xl font-black tracking-tight text-ink-primary sm:text-4xl">
          This page took a wrong turn
        </h1>
        <p className="mx-auto mt-3 max-w-md leading-relaxed text-ink-secondary">
          The page you requested doesn’t exist or has moved. Head back home or jump straight into your workspace.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn-secondary">
            Back to home
          </Link>
          <Link href="/dashboard" className="btn-primary">
            Open Dashboard
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

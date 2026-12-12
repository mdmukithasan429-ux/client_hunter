import type { ReactNode } from "react";
import { Reveal } from "./reveal";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

interface PageShellProps {
  eyebrow: string;
  title: ReactNode;
  description: string;
  children: ReactNode;
}

export function PageShell({ eyebrow, title, description, children }: PageShellProps) {
  return (
    <>
      <SiteHeader />
      <main id="main-content" className="animate-page-in">
        <div className="shell-container pb-6 pt-16 text-center sm:pt-20">
          <Reveal>
            <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-brand-orange">{eyebrow}</p>
            <h1 className="mx-auto mt-3 max-w-3xl font-display text-4xl font-black tracking-tight text-ink-primary sm:text-5xl">
              {title}
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-[17px] leading-relaxed text-ink-secondary">{description}</p>
          </Reveal>
        </div>
        <div className="shell-container pb-24">{children}</div>
      </main>
      <SiteFooter />
    </>
  );
}

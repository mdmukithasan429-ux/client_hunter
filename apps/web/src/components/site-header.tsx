"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BrandMark } from "./brand";
import { ThemeToggle } from "./theme-toggle";

const LINKS = [
  { href: "/features", label: "Features" },
  { href: "/platforms", label: "Platforms" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/pricing", label: "Pricing" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header
      className="sticky top-0 z-50 border-b backdrop-blur-xl"
      style={{
        background: "color-mix(in srgb, var(--app-bg) 82%, transparent)",
        borderColor: "var(--app-border)",
      }}
    >
      <div className="shell-container flex h-[68px] items-center gap-4">
        <Link href="/" aria-label="ClientHunter AI home" className="shrink-0 rounded-lg">
          <BrandMark />
        </Link>

        <nav aria-label="Primary" className="mx-auto hidden items-center gap-8 lg:flex">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-[15px] font-medium text-ink-secondary transition hover:text-ink-primary"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2 lg:ml-0">
          <ThemeToggle />
          <Link href="/signin" className="btn-secondary hidden !px-4 !py-2.5 sm:inline-flex">
            Sign In
          </Link>
          <Link href="/signup" className="btn-secondary hidden !px-4 !py-2.5 sm:inline-flex">
            Sign Up
          </Link>
          <Link href="/dashboard" className="btn-primary hidden !px-4 !py-2.5 sm:inline-flex">
            Launch App
            <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="h-4 w-4">
              <line x1="5" y1="12" x2="19" y2="12" />
              <polyline points="12 5 19 12 12 19" />
            </svg>
          </Link>
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border lg:hidden"
            style={{ borderColor: "var(--app-border)", background: "var(--app-card)" }}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((value) => !value)}
          >
            <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-5 w-5">
              {open ? (
                <>
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </>
              ) : (
                <>
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="18" x2="21" y2="18" />
                </>
              )}
            </svg>
          </button>
        </div>
      </div>

      {open && (
        <nav
          id="mobile-nav"
          aria-label="Mobile"
          className="border-t lg:hidden"
          style={{ borderColor: "var(--app-border)", background: "var(--app-surface)" }}
        >
          <div className="shell-container flex flex-col gap-1 py-4">
            {LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-xl px-3 py-3 text-[15px] font-semibold text-ink-secondary transition hover:bg-accent-soft hover:text-ink-primary"
              >
                {link.label}
              </Link>
            ))}
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Link href="/signin" onClick={() => setOpen(false)} className="btn-secondary">
                Sign In
              </Link>
              <Link href="/signup" onClick={() => setOpen(false)} className="btn-primary">
                Sign Up
              </Link>
            </div>
            <Link href="/dashboard" onClick={() => setOpen(false)} className="btn-primary mt-3 w-full">
              Launch App
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}

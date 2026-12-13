import type { Metadata, Viewport } from "next";
import { DM_Sans, Inter } from "next/font/google";
import Script from "next/script";
import type { ReactNode } from "react";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-dm-sans",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://lead.codernest.cloud";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "LeadPulse AI — AI-Powered B2B Lead Generation Platform",
    template: "%s | LeadPulse AI",
  },
  description:
    "LeadPulse AI discovers, enriches, and verifies your ideal B2B prospects in real time, then auto-generates hyper-personalized AI outreach.",
  keywords: ["B2B leads", "lead generation", "LinkedIn leads", "email verification", "AI outreach"],
  openGraph: {
    type: "website",
    siteName: "LeadPulse AI",
    title: "LeadPulse AI — AI-Powered B2B Lead Generation Platform",
    description:
      "Discover, enrich, and verify ideal B2B prospects in real time, then launch hyper-personalized AI outreach.",
    url: siteUrl,
  },
  twitter: {
    card: "summary_large_image",
    title: "LeadPulse AI — AI-Powered B2B Lead Generation Platform",
    description:
      "Discover, enrich, and verify ideal B2B prospects in real time, then launch hyper-personalized AI outreach.",
  },
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
    apple: "/favicon.svg",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#050914" },
    { media: "(prefers-color-scheme: light)", color: "#FFF5E9" },
  ],
};

const themeInitScript = `
try {
  var saved = localStorage.getItem('lp_theme');
  document.documentElement.dataset.theme = saved === 'light' ? 'light' : 'dark';
} catch (e) {
  document.documentElement.dataset.theme = 'dark';
}
`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${inter.variable} ${dmSans.variable}`}>
      <body className="font-sans antialiased">
        <Script id="lp-theme-init" strategy="beforeInteractive">
          {themeInitScript}
        </Script>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-brand-orange focus:px-4 focus:py-2 focus:font-bold focus:text-white"
        >
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}

"use client";

import React from "react";

export type IconVariant = "default" | "glass" | "gradient" | "mono" | "beacon";

/**
 * Signature ClientHunter AI Brand Mark
 * Engineered with geometric optical balance to scale from 16px favicons to 512px app icons.
 * Supports 5 brand-level finishes (`default`, `glass`, `gradient`, `mono`, `beacon`) and live SSE pulsing.
 */
export function LeadPulseIcon({
  size = 44,
  variant = "default",
  theme = "dark",
  animated = true,
  pulsing = false,
  className = "",
}: {
  size?: number;
  variant?: IconVariant;
  theme?: "dark" | "light";
  animated?: boolean;
  pulsing?: boolean;
  className?: string;
}) {
  const uid = React.useId().replace(/:/g, "");
  const isLight = theme === "light";

  const isMono = variant === "mono";
  const isGlass = variant === "glass";
  const isGradient = variant === "gradient";
  const isBeacon = variant === "beacon";

  const monoStroke = isLight ? "#10243B" : "#FFF5E9";
  const monoFill = isLight ? "#10243B" : "#FFF5E9";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 select-none transition-transform duration-300 ${
        pulsing ? "scale-110" : ""
      } ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`lp-bg-${uid}`} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1D416B" />
          <stop offset="55%" stopColor="#10243B" />
          <stop offset="100%" stopColor="#091626" />
        </linearGradient>

        <linearGradient id={`lp-ai-bg-${uid}`} x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4F46E5" />
          <stop offset="55%" stopColor="#7C3AED" />
          <stop offset="100%" stopColor="#F47B35" />
        </linearGradient>

        <linearGradient id={`lp-ring-${uid}`} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6366F1" />
          <stop offset="50%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#F47B35" />
        </linearGradient>

        <linearGradient id={`lp-wave-${uid}`} x1="11" y1="38" x2="46" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isGradient ? "#FFF5E9" : "#6366F1"} />
          <stop offset="48%" stopColor={isGradient ? "#FFE4D4" : "#F47B35"} />
          <stop offset="100%" stopColor="#FFB082" />
        </linearGradient>

        <linearGradient id={`lp-shine-${uid}`} x1="32" y1="2" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>

      {isMono ? (
        <rect x="3" y="3" width="58" height="58" rx="16" stroke={monoStroke} strokeWidth="2.5" fill="none" />
      ) : isGlass ? (
        <>
          <rect
            x="2"
            y="2"
            width="60"
            height="60"
            rx="16"
            fill={isLight ? "#10243B" : "#FFF5E9"}
            fillOpacity={isLight ? "0.07" : "0.08"}
          />
          <rect
            x="2.75"
            y="2.75"
            width="58.5"
            height="58.5"
            rx="15.25"
            stroke={`url(#lp-ring-${uid})`}
            strokeOpacity="0.7"
            strokeWidth="1.6"
          />
        </>
      ) : (
        <>
          <rect
            x="2"
            y="2"
            width="60"
            height="60"
            rx="16"
            fill={isGradient ? `url(#lp-ai-bg-${uid})` : `url(#lp-bg-${uid})`}
          />
          <rect
            x="2.75"
            y="2.75"
            width="58.5"
            height="58.5"
            rx="15.25"
            stroke={`url(#lp-ring-${uid})`}
            strokeOpacity={pulsing || isBeacon ? "0.95" : "0.55"}
            strokeWidth={pulsing || isBeacon ? "2.2" : "1.5"}
          />
          <rect x="3.5" y="3.5" width="57" height="28" rx="14" fill={`url(#lp-shine-${uid})`} />
        </>
      )}

      {!isMono && (
        <g stroke="#FFF5E9" strokeOpacity="0.06" strokeWidth="1">
          <line x1="44" y1="8" x2="44" y2="36" />
          <line x1="30" y1="22" x2="58" y2="22" />
        </g>
      )}

      <circle
        cx="44"
        cy="22"
        r="14"
        stroke={isMono ? monoStroke : isGradient ? "#FFF5E9" : "#F47B35"}
        strokeOpacity={pulsing || isBeacon ? "0.6" : "0.26"}
        strokeWidth="1.6"
        className={animated ? "origin-[44px_22px] animate-ping" : ""}
        style={animated ? { animationDuration: pulsing || isBeacon ? "1.1s" : "3.2s" } : undefined}
      />
      <circle
        cx="44"
        cy="22"
        r="9"
        stroke={isMono ? monoStroke : isGradient ? "#FFF5E9" : "#F47B35"}
        strokeOpacity={pulsing || isBeacon ? "0.8" : "0.45"}
        strokeWidth="1.5"
      />

      <path
        d="M11 38H20L25.5 25L32.5 45L38.5 29L44 22"
        stroke={isMono ? monoStroke : `url(#lp-wave-${uid})`}
        strokeWidth="4.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      <circle
        cx="44"
        cy="22"
        r={pulsing ? "6" : "5"}
        fill={isMono ? monoFill : isGradient ? "#FFF5E9" : "#F47B35"}
      />
      <circle
        cx="44"
        cy="22"
        r="2.1"
        fill={isMono ? (isLight ? "#FFF5E9" : "#10243B") : isGradient ? "#4F46E5" : "#FFF5E9"}
      />
    </svg>
  );
}

/**
 * Stylish Brand-Level Feature & Product Icon Suite
 * Custom-crafted 24x24 / 32x32 duotone SVG icons matching ClientHunter AI's exact palette & geometry.
 */
export const LeadPulseFeatureIcons = {
  RadarDiscovery: ({ className = "w-6 h-6" }: { className?: string }) => (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <circle cx="16" cy="16" r="12" stroke="#6366F1" strokeOpacity="0.35" strokeWidth="2" />
      <circle cx="16" cy="16" r="7.5" stroke="#8B5CF6" strokeOpacity="0.6" strokeWidth="2" />
      <path d="M16 16L24.5 7.5" stroke="#F47B35" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="24.5" cy="7.5" r="3" fill="#F47B35" />
      <circle cx="16" cy="16" r="2.2" fill="#FFF5E9" />
    </svg>
  ),
  VerifiedShield: ({ className = "w-6 h-6" }: { className?: string }) => (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <path
        d="M16 3.5L26.5 7.8V15.4C26.5 22.1 22.1 27.6 16 29.5C9.9 27.6 5.5 22.1 5.5 15.4V7.8L16 3.5Z"
        fill="#6366F1"
        fillOpacity="0.16"
        stroke="#8B5CF6"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M11.5 16.2L14.6 19.3L21 12.8" stroke="#F47B35" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  NovaCopilot: ({ className = "w-6 h-6" }: { className?: string }) => (
    // Actual ClientHunter brand mark at feature-icon scale: navy squircle,
    // orange ring, ECG pulse wave into the verified-lead target node.
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <rect x="2.5" y="2.5" width="27" height="27" rx="8" fill="#10243B" stroke="#F47B35" strokeWidth="1.4" />
      <circle cx="21" cy="12" r="4.6" stroke="#F47B35" strokeOpacity="0.55" strokeWidth="1.4" />
      <path
        d="M6 19.5H10.5L12.8 13L16.2 22L18.4 16.8L21 12"
        stroke="#F47B35"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="21" cy="12" r="2.4" fill="#F47B35" />
      <circle cx="21" cy="12" r="1" fill="#FFF5E9" />
    </svg>
  ),
  LiveStreamBolt: ({ className = "w-6 h-6" }: { className?: string }) => (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="6" width="24" height="20" rx="6" fill="#F47B35" fillOpacity="0.14" stroke="#F47B35" strokeWidth="2" />
      <path
        d="M7.5 17H11.5L14 11.5L17.5 21L20.5 14.5L24.5 14.5"
        stroke="#F47B35"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="24.5" cy="14.5" r="2.2" fill="#8B5CF6" />
    </svg>
  ),
  PipelineFunnel: ({ className = "w-6 h-6" }: { className?: string }) => (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <rect x="5" y="6" width="22" height="5" rx="2.5" fill="#6366F1" fillOpacity="0.25" stroke="#6366F1" strokeWidth="1.8" />
      <rect x="8.5" y="14" width="15" height="5" rx="2.5" fill="#8B5CF6" fillOpacity="0.25" stroke="#8B5CF6" strokeWidth="1.8" />
      <rect x="12" y="22" width="8" height="5" rx="2.5" fill="#F47B35" fillOpacity="0.3" stroke="#F47B35" strokeWidth="1.8" />
    </svg>
  ),
  MultiPlatformSync: ({ className = "w-6 h-6" }: { className?: string }) => (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <circle cx="8" cy="9" r="3.5" fill="#6366F1" fillOpacity="0.25" stroke="#6366F1" strokeWidth="2" />
      <circle cx="24" cy="9" r="3.5" fill="#8B5CF6" fillOpacity="0.25" stroke="#8B5CF6" strokeWidth="2" />
      <circle cx="16" cy="24" r="4" fill="#F47B35" fillOpacity="0.25" stroke="#F47B35" strokeWidth="2" />
      <path d="M10.8 11.5L14 20.5M21.2 11.5L18 20.5M11.5 9H20.5" stroke="#94A3B8" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  ),
};

/**
 * Official Multi-Color Google & Theme-Adaptive Apple OAuth Logos
 */
export function GoogleBrandLogo({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.25 0-6-2.19-6.98-5.14H1.01v3.14C3.05 21.2 7.24 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.02 14.03c-.25-.74-.39-1.54-.39-2.36 0-.82.14-1.62.39-2.36V6.17H1.01C.37 7.45 0 8.88 0 10.39s.37 2.94 1.01 4.22l4.01-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.79 0 3.41.62 4.68 1.82l3.51-3.51C18.07 1.19 15.3 0 12 0 7.24 0 3.05 2.8 1.01 6.83l4.01 3.14c.98-2.95 3.73-5.22 6.98-5.22Z"
      />
    </svg>
  );
}

export function AppleBrandLogo({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01ZM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25Z" />
    </svg>
  );
}

export type FeatureIconName =
  | "RadarDiscovery"
  | "VerifiedShield"
  | "NovaCopilot"
  | "LiveStreamBolt"
  | "PipelineFunnel"
  | "MultiPlatformSync";

/** Switch renderer so server components pass a serializable name, not a component reference. */
export function FeatureIcon({ name, className = "h-7 w-7" }: { name: FeatureIconName; className?: string }) {
  switch (name) {
    case "RadarDiscovery":
      return <LeadPulseFeatureIcons.RadarDiscovery className={className} />;
    case "VerifiedShield":
      return <LeadPulseFeatureIcons.VerifiedShield className={className} />;
    case "NovaCopilot":
      return <LeadPulseFeatureIcons.NovaCopilot className={className} />;
    case "LiveStreamBolt":
      return <LeadPulseFeatureIcons.LiveStreamBolt className={className} />;
    case "PipelineFunnel":
      return <LeadPulseFeatureIcons.PipelineFunnel className={className} />;
    case "MultiPlatformSync":
      return <LeadPulseFeatureIcons.MultiPlatformSync className={className} />;
  }
}

/**
 * Adaptive Brand Logo Component for Navbar, Footer, Auth Shell, and Favicons
 */
export function BrandLogo({
  variant = "navbar",
  iconVariant = "default",
  theme = "dark",
  animated = true,
  pulsing = false,
  liveCount,
  className = "",
}: {
  variant?: "navbar" | "footer" | "icon" | "auth";
  iconVariant?: IconVariant;
  theme?: "dark" | "light";
  animated?: boolean;
  pulsing?: boolean;
  liveCount?: number;
  className?: string;
}) {
  const isLight = theme === "light";

  if (variant === "icon") {
    return (
      <LeadPulseIcon size={48} variant={iconVariant} theme={theme} animated={animated} pulsing={pulsing} className={className} />
    );
  }

  if (variant === "auth") {
    return (
      <div className={`inline-flex flex-col items-center gap-3 select-none ${className}`}>
        <LeadPulseIcon size={60} variant={iconVariant} theme={theme} animated={animated} pulsing={pulsing} />
        <div className="flex items-center gap-2">
          <span className={`font-display text-2xl font-extrabold tracking-tight ${isLight ? "text-[#10243B]" : "text-[#FFF5E9]"}`}>
            Client<span className="text-[#F47B35]">Hunter</span>
          </span>
          <span className="rounded-md bg-gradient-to-br from-[#6366F1] to-[#8B5CF6] px-2 py-0.5 text-xs font-extrabold tracking-wider text-white shadow-sm">
            AI
          </span>
        </div>
        <span className={`text-xs font-medium ${isLight ? "text-[#10243B]/65" : "text-slate-400"}`}>
          Hunt Verified B2B Buyers on the Pulse
        </span>
      </div>
    );
  }

  if (variant === "footer") {
    return (
      <div className={`inline-flex flex-col gap-3.5 select-none ${className}`}>
        <div className="flex items-center gap-3.5">
          <LeadPulseIcon size={50} variant={iconVariant} theme={theme} animated={animated} pulsing={pulsing} />
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className={`font-display text-2xl font-extrabold tracking-tight ${isLight ? "text-[#10243B]" : "text-[#FFF5E9]"}`}>
                Client<span className="text-[#F47B35]">Hunter</span>
              </span>
              <span className="rounded-md bg-gradient-to-br from-[#6366F1] to-[#8B5CF6] px-2 py-0.5 text-xs font-extrabold tracking-wider text-white shadow-sm">
                AI
              </span>
            </div>
            <span className={`text-xs font-medium ${isLight ? "text-[#10243B]/70" : "text-slate-400"}`}>
              Real-Time B2B Lead Intelligence &amp; Verification
            </span>
          </div>
        </div>
        <div
          className={`inline-flex w-fit items-center gap-2.5 rounded-full border px-3.5 py-1.5 text-[11px] font-semibold tracking-wide transition-colors ${
            isLight
              ? "border-[#10243B]/15 bg-[#10243B]/5 text-[#10243B]/85"
              : "border-white/10 bg-white/5 text-slate-300"
          }`}
        >
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          <span>SSE STREAM ACTIVE</span>
          {typeof liveCount === "number" && (
            <span className="rounded-full bg-[#F47B35]/20 px-2 py-0.5 font-mono text-[10px] font-bold text-[#F47B35]">
              {liveCount.toLocaleString()} VERIFIED
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`group inline-flex items-center gap-3 select-none ${className}`}>
      <div className="transition-transform duration-200 group-hover:scale-105">
        <LeadPulseIcon size={40} variant={iconVariant} theme={theme} animated={animated} pulsing={pulsing} />
      </div>
      <div className="flex items-center gap-2">
        <span className={`font-display text-xl font-extrabold tracking-tight transition-colors ${isLight ? "text-[#10243B]" : "text-[#FFF5E9]"}`}>
          Client<span className="text-[#F47B35]">Hunter</span>
        </span>
        <span className="rounded-md bg-gradient-to-br from-[#6366F1] to-[#8B5CF6] px-1.5 py-0.5 text-[11px] font-extrabold tracking-wider text-white shadow-sm">
          AI
        </span>
      </div>
    </div>
  );
}

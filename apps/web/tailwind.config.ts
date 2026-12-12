import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  darkMode: ["selector", '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        brand: {
          orange: "#F47B35",
          navy: "#10243B",
          cream: "#FFF5E9",
        },
        surface: {
          base: "var(--app-bg)",
          elevated: "var(--app-surface)",
          card: "var(--app-card)",
        },
        ink: {
          primary: "var(--text-primary)",
          secondary: "var(--text-secondary)",
          muted: "var(--text-muted)",
        },
        line: "var(--app-border)",
        accent: {
          DEFAULT: "var(--accent)",
          soft: "var(--accent-soft)",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "Inter", "system-ui", "sans-serif"],
        display: ["var(--font-dm-sans)", "DM Sans", "Inter", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 18px 50px -18px rgb(2 6 23 / 0.35)",
        lift: "0 24px 70px -20px rgb(2 6 23 / 0.45)",
        glow: "0 10px 40px -8px var(--accent-glow)",
      },
      keyframes: {
        "page-in": {
          from: { opacity: "0", transform: "translateY(14px)", filter: "blur(3px)" },
          to: { opacity: "1", transform: "translateY(0)", filter: "blur(0)" },
        },
        "view-enter": {
          from: { opacity: "0", transform: "translateY(18px) scale(.995)", filter: "blur(4px)" },
          to: { opacity: "1", transform: "translateY(0) scale(1)", filter: "blur(0)" },
        },
        "view-leave": {
          from: { opacity: "1", transform: "translateY(0)" },
          to: { opacity: "0", transform: "translateY(-10px)", filter: "blur(2px)" },
        },
        "rise-in": {
          from: { opacity: "0", transform: "translateY(14px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "page-in": "page-in .5s cubic-bezier(.16,1,.3,1) both",
        "view-enter": "view-enter .45s cubic-bezier(.16,1,.3,1) both",
        "view-leave": "view-leave .18s ease-in both",
        "rise-in": "rise-in .5s cubic-bezier(.16,1,.3,1) both",
      },
    },
  },
  plugins: [],
};

export default config;

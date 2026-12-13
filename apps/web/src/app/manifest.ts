import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ClientHunter AI — AI-Powered B2B Lead Generation Platform",
    short_name: "ClientHunter",
    description:
      "Discover, enrich, and verify your ideal B2B prospects in real time, then auto-generate hyper-personalized AI outreach.",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#050914",
    theme_color: "#10243B",
    icons: [
      {
        src: "/favicon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}

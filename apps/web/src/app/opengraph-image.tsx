import { ImageResponse } from "next/og";

export const alt = "ClientHunter AI — AI-Powered B2B Lead Generation Platform";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#10243B",
          position: "relative",
        }}
      >
        {/* Decorative radar rings */}
        <div
          style={{
            position: "absolute",
            right: -140,
            top: -140,
            width: 420,
            height: 420,
            borderRadius: "50%",
            border: "3px solid rgba(244,123,53,0.35)",
            display: "flex",
          }}
        />
        <div
          style={{
            position: "absolute",
            right: -60,
            top: -60,
            width: 260,
            height: 260,
            borderRadius: "50%",
            border: "3px solid rgba(99,102,241,0.4)",
            display: "flex",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: -160,
            bottom: -180,
            width: 380,
            height: 380,
            borderRadius: "50%",
            border: "3px solid rgba(99,102,241,0.25)",
            display: "flex",
          }}
        />

        {/* Brand mark: navy squircle with pulse */}
        <div
          style={{
            width: 96,
            height: 96,
            borderRadius: 26,
            backgroundColor: "#0B192C",
            border: "3px solid #F47B35",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 36,
          }}
        >
          <svg width="58" height="58" viewBox="0 0 32 32" fill="none">
            <path
              d="M4 19.5H10.5L12.8 13L16.2 22L18.4 16.8L24 12"
              stroke="#F47B35"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="24" cy="12" r="3" fill="#F47B35" />
          </svg>
        </div>

        {/* Wordmark */}
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ display: "flex", fontSize: 76, fontWeight: 800, letterSpacing: -1 }}>
            <span style={{ color: "#FFF5E9" }}>Client</span>
            <span style={{ color: "#F47B35" }}>Hunter</span>
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 26,
              fontWeight: 800,
              color: "#FFFFFF",
              backgroundColor: "#6366F1",
              borderRadius: 10,
              padding: "6px 14px",
              marginTop: 18,
            }}
          >
            AI
          </div>
        </div>

        <div
          style={{
            display: "flex",
            marginTop: 22,
            fontSize: 32,
            fontWeight: 600,
            color: "#CBD5E1",
          }}
        >
          AI-Powered B2B Lead Generation Platform
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 14,
            fontSize: 21,
            color: "#94A3B8",
          }}
        >
          Discover · Enrich · Verify · Outreach — in real time
        </div>
      </div>
    ),
    { ...size },
  );
}

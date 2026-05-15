import { ImageResponse } from "next/og";

export const alt =
  "Directus Sales Coach — practice voice calls with realistic prospect personas";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background:
            "linear-gradient(145deg, #08090b 0%, #12101a 42%, #1a1030 100%)",
          fontFamily:
            "ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif",
        }}
      >
        <div
          style={{
            color: "#6644ff",
            fontSize: 26,
            fontWeight: 600,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
          }}
        >
          Directus Sales Coach
        </div>
        <div
          style={{
            marginTop: 28,
            color: "#f8fafc",
            fontSize: 56,
            fontWeight: 700,
            textAlign: "center",
            lineHeight: 1.12,
            maxWidth: 1040,
            padding: "0 48px",
          }}
        >
          Practice selling Directus — coached after every call
        </div>
        <div
          style={{
            marginTop: 36,
            color: "#94a3b8",
            fontSize: 28,
            fontWeight: 500,
            textAlign: "center",
            maxWidth: 900,
            lineHeight: 1.35,
          }}
        >
          Five ICP personas · Directus-specific rubric · ElevenLabs voice
        </div>
      </div>
    ),
    { ...size },
  );
}

import { ImageResponse } from "next/og";

export const alt =
  "SDR Role-Play Coach — practice cold calls with AI prospects";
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
            "linear-gradient(145deg, #020617 0%, #0f172a 42%, #022c22 100%)",
          fontFamily:
            "ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif",
        }}
      >
        <div
          style={{
            color: "#34d399",
            fontSize: 26,
            fontWeight: 600,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
          }}
        >
          SDR Role-Play Coach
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
          Practice with AI prospects — get coached after every call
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
          Five realistic personas · Claude coaching rubric · ElevenLabs
          Conversational AI
        </div>
      </div>
    ),
    { ...size },
  );
}

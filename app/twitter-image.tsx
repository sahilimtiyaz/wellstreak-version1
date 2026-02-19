import { ImageResponse } from "next/og";

export const runtime = "edge";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function TwitterImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 18,
          padding: "64px 76px",
          background:
            "radial-gradient(circle at 80% 12%, rgba(79, 209, 255, 0.22) 0%, transparent 40%), linear-gradient(140deg, #0A0F1C 0%, #0B3C5D 60%, #1EA7FF 100%)",
          color: "#FFFFFF",
          fontFamily: "Inter, sans-serif",
        }}
      >
        <div style={{ fontSize: 30, letterSpacing: 2, opacity: 0.9 }}>WELL STREAK AI</div>
        <div style={{ fontSize: 72, fontWeight: 800, lineHeight: 1.05 }}>AI Workforce Platform</div>
        <div style={{ fontSize: 34, opacity: 0.9 }}>
          Hire, train, and deploy role-based AI employees across your channels.
        </div>
      </div>
    ),
    size,
  );
}

import { ImageResponse } from "next/og";

export const runtime = "edge";
export const size = {
  width: 1200,
  height: 630,
};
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
          justifyContent: "space-between",
          padding: "60px 72px",
          background:
            "radial-gradient(circle at 18% 8%, rgba(79, 209, 255, 0.25) 0%, transparent 42%), linear-gradient(135deg, #0A0F1C 0%, #0B3C5D 55%, #1EA7FF 100%)",
          color: "#FFFFFF",
          fontFamily: "Inter, sans-serif",
        }}
      >
        <div
          style={{
            display: "inline-flex",
            border: "1px solid rgba(79, 209, 255, 0.55)",
            borderRadius: 999,
            padding: "10px 18px",
            fontSize: 26,
            letterSpacing: 2,
          }}
        >
          WELL STREAK AI
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ fontSize: 68, fontWeight: 800, lineHeight: 1.06 }}>Hire Your AI Team</div>
          <div style={{ fontSize: 34, opacity: 0.92 }}>
            Sales, Support, and HR AI employees for real business workflows
          </div>
        </div>
      </div>
    ),
    size,
  );
}

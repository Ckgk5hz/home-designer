import { ImageResponse } from "next/og";

export const dynamic = "force-static";

export const alt = "Home Designer: design your home together, in 3D";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The preview card shown when a link is shared in WhatsApp, iMessage or Slack. */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "linear-gradient(135deg, #fff7ed 0%, #fed7aa 100%)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ width: 72, height: 72, borderRadius: 18, background: "#f97316", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2" strokeLinejoin="round">
              <path d="M3 11 12 4l9 7" />
              <path d="M5 10v10h14V10" />
            </svg>
          </div>
          <div style={{ fontSize: 40, fontWeight: 700, color: "#1c1917" }}>Home Designer</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ fontSize: 76, fontWeight: 800, color: "#1c1917", lineHeight: 1.05 }}>Design your home together.</div>
          <div style={{ fontSize: 34, color: "#57534e" }}>Rooms, paint, tiles and real finds, then walk through it in 3D.</div>
        </div>
      </div>
    ),
    size,
  );
}

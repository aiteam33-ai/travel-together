import { ImageResponse } from "next/og";
import { BRAND } from "@/lib/brand";

// Default share picture for every page that doesn't have its own (tour
// pages generate theirs in app/tours/[slug]/opengraph-image.tsx).
export const alt = `${BRAND.name} — Go somewhere, together`;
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
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "linear-gradient(135deg, #3b1f78 0%, #5b21b6 60%, #7c3aed 100%)",
          color: "white",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ width: 60, height: 60, borderRadius: 16, background: "white", color: "#5b21b6", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 38, fontWeight: 700 }}>
            P
          </div>
          <div style={{ fontSize: 34, fontWeight: 700 }}>{BRAND.name}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontSize: 92, fontWeight: 700, lineHeight: 1.02 }}>Go somewhere, together.</div>
          <div style={{ fontSize: 36, color: "#fcefd6" }}>{BRAND.tagline}</div>
        </div>
        <div style={{ display: "flex", gap: 14 }}>
          {["Tours", "Treks", "Pilgrimages", "Group planning"].map((t) => (
            <div key={t} style={{ fontSize: 24, padding: "8px 20px", borderRadius: 999, background: "rgba(255,255,255,0.14)" }}>
              {t}
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}

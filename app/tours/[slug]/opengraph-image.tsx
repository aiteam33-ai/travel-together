import { ImageResponse } from "next/og";
import { getTourBySlug, cheapestUpcomingPrice } from "@/lib/data/tours";
import { BRAND } from "@/lib/brand";

// The picture WhatsApp, Facebook, X and LinkedIn show when a tour link is shared.
export const alt = "Tour photo with name, length and starting price";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const revalidate = 3600;

const rupees = (paise: number) => `Rs. ${Math.round(paise / 100).toLocaleString("en-IN")}`;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tour = await getTourBySlug(slug);

  if (!tour) {
    return new ImageResponse(
      (
        <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#5b21b6", color: "white", fontSize: 72 }}>
          {BRAND.name}
        </div>
      ),
      size,
    );
  }

  const price = cheapestUpcomingPrice(tour);
  const details = [`${tour.durationDays} days · ${tour.durationNights} nights`, price ? `from ${rupees(price)} per person` : null].filter(Boolean).join("   ·   ");

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#1c1530" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders plain <img> */}
        <img src={tour.heroImage} alt="" width={1200} height={630} style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", objectFit: "cover" }} />
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            display: "flex",
            backgroundImage: "linear-gradient(to top, rgba(15,10,30,0.96) 0%, rgba(15,10,30,0.78) 38%, rgba(15,10,30,0.25) 70%, rgba(15,10,30,0.45) 100%)",
          }}
        />
        <div style={{ position: "absolute", top: 44, left: 56, display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ width: 52, height: 52, borderRadius: 14, background: "#5b21b6", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32, fontWeight: 700 }}>
            P
          </div>
          <div style={{ color: "white", fontSize: 30, fontWeight: 700, textShadow: "0 2px 8px rgba(0,0,0,0.5)" }}>{BRAND.name}</div>
        </div>
        <div style={{ position: "absolute", left: 56, right: 56, bottom: 52, display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ color: "white", fontSize: tour.title.length > 40 ? 58 : 70, fontWeight: 700, lineHeight: 1.08, textShadow: "0 2px 12px rgba(0,0,0,0.45)" }}>{tour.title}</div>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ color: "#fcefd6", fontSize: 32, textShadow: "0 2px 8px rgba(0,0,0,0.5)" }}>{details}</div>
          </div>
          <div style={{ display: "flex", marginTop: 4 }}>
            <div style={{ background: "#e39b2d", color: "#1c1530", fontSize: 24, fontWeight: 700, padding: "8px 18px", borderRadius: 999 }}>
              See the whole trip cost upfront
            </div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}

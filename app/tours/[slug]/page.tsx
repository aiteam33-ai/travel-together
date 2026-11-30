import TourImage from "@/app/components/TourImage";
import { prisma } from "@/lib/db/client";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getTourBySlug, parseJsonField, cheapestUpcomingPrice } from "@/lib/data/tours";
import JsonLd from "@/app/components/seo/JsonLd";
import { absoluteUrl } from "@/lib/site";
import { BRAND } from "@/lib/brand";
import { formatRupees } from "@/lib/pricing/format";
import TripCostCalculator from "@/app/components/pricing/TripCostCalculator";
import TourPricePanel from "@/app/components/tour/TourPricePanel";
import SectionChips from "@/app/components/tour/SectionChips";
import WishlistButton from "@/app/components/WishlistButton";
import SeatsBar from "@/app/components/tour/SeatsBar";
import { formatDateIST } from "@/lib/pricing/format";
import RevealOnScroll from "@/app/components/motion/RevealOnScroll";

interface ItineraryDay { day: number; title: string; description: string }
interface Hotel { city: string; name: string; rating: number }
interface Faq { q: string; a: string }
interface CancellationRule { daysBefore: number; feePercent: number }

// Pre-built for every tour and refreshed every 60s (seat counts are live
// inventory); checkout re-checks seats on the server before booking.
export const revalidate = 60;

export async function generateStaticParams() {
  const tours = await prisma.tour.findMany({ select: { slug: true } });
  return tours.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const tour = await getTourBySlug(slug);
  if (!tour) return { title: "Tour not found", robots: { index: false } };
  const price = cheapestUpcomingPrice(tour);
  const description = `${tour.summary} ${tour.durationDays} days / ${tour.durationNights} nights${price ? `, from ${formatRupees(price)} per person with taxes shown upfront` : ""}.`;
  return {
    title: tour.title,
    description,
    alternates: { canonical: `/tours/${tour.slug}` },
    openGraph: { type: "website", title: tour.title, description, url: `/tours/${tour.slug}` },
    twitter: { card: "summary_large_image", title: tour.title, description },
  };
}

const TAG_LABELS: Record<string, string> = {
  FAMILY: "Families",
  HONEYMOON: "Honeymooners",
  SENIOR_CITIZENS: "Senior citizens",
  WOMEN_ONLY: "Women",
  PILGRIMAGE: "Pilgrims",
  TREK: "Trekkers",
};

export default async function TourDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tour = await getTourBySlug(slug);
  if (!tour) notFound();

  // Structured rows first (TourDay / TourImage / CancellationSlab); the old
  // JSON columns are only a fallback for a tour that has no rows yet.
  const itinerary: ItineraryDay[] = tour.days.length
    ? tour.days.map((d) => ({ day: d.dayNumber, title: d.title, description: d.description }))
    : parseJsonField<ItineraryDay[]>(tour.itinerary, []);
  const inclusions = parseJsonField<string[]>(tour.inclusions, []);
  const exclusions = parseJsonField<string[]>(tour.exclusions, []);
  const hotels = parseJsonField<Hotel[]>(tour.hotels, []);
  const faqs = parseJsonField<Faq[]>(tour.faqs, []);
  const cancellation: CancellationRule[] = tour.cancellationSlabs.length
    ? tour.cancellationSlabs.map((c) => ({ daysBefore: c.daysBefore, feePercent: c.feePercent }))
    : parseJsonField<CancellationRule[]>(tour.cancellationPolicy, []);
  const documentsNeeded = parseJsonField<string[]>(tour.documentsNeeded, []);
  const heroImage = tour.images.find((i) => i.position === 0)?.url ?? tour.heroImage;
  const gallery = tour.images.length
    ? tour.images.filter((i) => i.position > 0).map((i) => i.url)
    : tour.gallery.split(",");
  const gearList = tour.gearList ? parseJsonField<string[]>(tour.gearList, []) : [];

  const futureDepartures = tour.departures
    .filter((d) => d.startDate >= new Date())
    .map((d) => ({ id: d.id, startDate: d.startDate.toISOString(), seatsLeft: d.totalSeats - d.seatsBooked, totalSeats: d.totalSeats }));

  const cheapest = cheapestUpcomingPrice(tour);
  const tourUrl = absoluteUrl(`/tours/${tour.slug}`);
  const tripLd = {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    name: tour.title,
    description: tour.summary,
    url: tourUrl,
    image: [heroImage, ...gallery.filter(Boolean)],
    touristType: tour.tags.split(",").map((t) => TAG_LABELS[t]).filter(Boolean),
    itinerary: {
      "@type": "ItemList",
      numberOfItems: itinerary.length,
      itemListElement: itinerary.map((d) => ({ "@type": "ListItem", position: d.day, name: `Day ${d.day}: ${d.title}`, description: d.description })),
    },
    ...(cheapest
      ? {
          offers: {
            "@type": "Offer",
            price: (cheapest / 100).toFixed(2),
            priceCurrency: "INR",
            url: tourUrl,
            availability: futureDepartures.some((d) => d.seatsLeft > 0) ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
          },
        }
      : {}),
    provider: { "@type": "TravelAgency", name: BRAND.name, url: absoluteUrl("/") },
  };

  return (
    <div className="mx-auto max-w-[1280px] pb-20 md:pb-10">
      <JsonLd data={tripLd} />
      {/* Hero, title & metadata — sits above the sticky tab bar, so it's
          never the thing the tabs end up covering. */}
      <div id="overview" className="scroll-mt-[90px]">
        <div className="grid grid-cols-3 gap-2">
          <TourImage
            src={heroImage}
            alt={`${tour.title}, ${tour.durationDays}-day tour`}
            aspect="fill"
            containerClassName="col-span-2 h-80 overflow-hidden rounded-xl"
            imageClassName="object-cover"
            sizes="(max-width: 768px) 66vw, 840px"
            priority
          />
          <div className="flex flex-col gap-2">
            {gallery.slice(0, 2).map((g, i) => (
              <TourImage
                key={i}
                src={g}
                alt={`${tour.title}, view ${i + 1}`}
                aspect="fill"
                containerClassName="h-[9.5rem] overflow-hidden rounded-xl"
                imageClassName="object-cover"
                sizes="(max-width: 768px) 33vw, 420px"
              />
            ))}
          </div>
        </div>
        <h1 className="font-display tracking-tight mt-4 text-3xl font-bold">{tour.title}</h1>
        <p className="mt-1 text-foreground-muted">{tour.summary}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <span className="rounded-full border border-border px-3 py-1">{tour.durationDays} days / {tour.durationNights} nights</span>
          <span className="rounded-full border border-border px-3 py-1">{tour.category}</span>
          {tour.tags.split(",").map((tag) => (
            <span key={tag} className="rounded-full border border-border px-3 py-1">{tag.replace(/_/g, " ")}</span>
          ))}
          <WishlistButton tourId={tour.id} />
        </div>
        {futureDepartures[0] && <SeatsBar seatsLeft={futureDepartures[0].seatsLeft} totalSeats={futureDepartures[0].totalSeats} />}
      </div>

      {/* Sticky section nav — directly below the title/metadata block */}
      <SectionChips />

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[68fr_32fr] lg:items-start">
        <div className="space-y-8">
          {tour.difficulty && (
            <section aria-labelledby="trek-info" className="rounded-xl border border-border bg-surface p-6">
              <h2 id="trek-info" className="font-heading text-xl font-bold">Trek details</h2>
              <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3 text-sm">
                <div><dt className="font-semibold">Difficulty</dt><dd>{tour.difficulty}</dd></div>
                <div><dt className="font-semibold">Max altitude</dt><dd>{tour.altitudeMeters} m</dd></div>
                <div><dt className="font-semibold">Fitness requirement</dt><dd>{tour.fitnessNote}</dd></div>
              </dl>
              {gearList.length > 0 && (
                <>
                  <h3 className="mt-4 font-semibold">Gear list</h3>
                  <ul className="mt-2 list-disc pl-5 text-sm">{gearList.map((g) => <li key={g}>{g}</li>)}</ul>
                </>
              )}
            </section>
          )}

          <RevealOnScroll
            as="section"
            id="itinerary"
            aria-labelledby="itinerary-heading"
            className="scroll-mt-[150px] rounded-xl border border-border bg-surface p-6"
          >
            <h2 id="itinerary-heading" className="font-heading text-xl font-bold">Day-wise itinerary</h2>
            <ol className="mt-4 space-y-4">
              {itinerary.map((d) => (
                <li key={d.day} className="rounded-lg border border-border bg-background p-4">
                  <p className="font-semibold">Day {d.day}: {d.title}</p>
                  <p className="mt-1 text-sm text-foreground-muted">{d.description}</p>
                </li>
              ))}
            </ol>
          </RevealOnScroll>

          <RevealOnScroll
            as="div"
            id="inclusions"
            className="scroll-mt-[150px] grid grid-cols-1 gap-5 rounded-xl border border-border bg-surface p-6 sm:grid-cols-2"
          >
            <section>
              <h2 className="font-heading text-xl font-bold">Inclusions</h2>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">{inclusions.map((i) => <li key={i}>{i}</li>)}</ul>
            </section>
            <section>
              <h2 className="font-heading text-xl font-bold">Exclusions</h2>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">{exclusions.map((i) => <li key={i}>{i}</li>)}</ul>
            </section>
          </RevealOnScroll>

          <RevealOnScroll as="section" id="hotels" className="scroll-mt-[150px] rounded-xl border border-border bg-surface p-6">
            <h2 className="font-heading text-xl font-bold">Hotels</h2>
            <ul className="mt-3 space-y-1 text-sm">{hotels.map((h) => <li key={h.name}>{h.city}: {h.name} ({h.rating}★, indicative)</li>)}</ul>
          </RevealOnScroll>

          <RevealOnScroll as="section" className="rounded-xl border border-border bg-surface p-6">
            <h2 className="font-heading text-xl font-bold">Documents needed</h2>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">{documentsNeeded.map((d) => <li key={d}>{d}</li>)}</ul>
          </RevealOnScroll>

          <RevealOnScroll
            as="section"
            id="policies"
            aria-labelledby="cancellation-heading"
            className="scroll-mt-[150px] rounded-xl border border-border bg-surface p-6"
          >
            <h2 id="cancellation-heading" className="font-heading text-xl font-bold">Cancellation policy</h2>
            <table className="mt-3 w-full text-sm">
              <thead><tr className="text-left"><th className="py-1">Cancelled before departure</th><th>Fee</th></tr></thead>
              <tbody>
                {cancellation.map((c) => (
                  <tr key={c.daysBefore} className="border-t border-border">
                    <td className="py-1">{c.daysBefore} days or more</td>
                    <td>{c.feePercent}% of package cost</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </RevealOnScroll>

          <RevealOnScroll as="section" aria-labelledby="faq-heading" className="rounded-xl border border-border bg-surface p-6">
            <h2 id="faq-heading" className="font-heading text-xl font-bold">FAQs</h2>
            <div className="mt-3 space-y-3">
              {faqs.map((f) => (
                <details key={f.q} className="rounded-lg border border-border bg-background p-4">
                  <summary className="cursor-pointer font-semibold">{f.q}</summary>
                  <p className="mt-2 text-sm text-foreground-muted">{f.a}</p>
                </details>
              ))}
            </div>
          </RevealOnScroll>

          {tour.reviews.length > 0 && (
            <RevealOnScroll
              as="section"
              id="reviews"
              aria-labelledby="reviews-heading"
              className="scroll-mt-[150px] rounded-xl border border-border bg-surface p-6"
            >
              <h2 id="reviews-heading" className="font-heading text-xl font-bold">Reviews</h2>
              <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {tour.reviews.map((r) => {
                  const photos: string[] = r.photos ? JSON.parse(r.photos) : [];
                  return (
                    <div key={r.id} className="rounded-lg border border-border bg-background p-4 text-sm">
                      <p>{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</p>
                      <p className="mt-1">{r.text}</p>
                      {photos.length > 0 && (
                        <div className="mt-2 flex gap-2 overflow-x-auto">
                          {photos.map((url, i) => (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img key={i} src={url} alt="Review photo" className="h-20 w-20 shrink-0 rounded-md object-cover" />
                          ))}
                        </div>
                      )}
                      <p className="mt-2 font-semibold">
                        {r.name} {r.verifiedBooking && <span className="ml-1 rounded bg-success/10 px-1.5 py-0.5 text-xs font-medium text-success">Verified booking</span>}
                      </p>
                      <p className="text-xs text-foreground-muted">{formatDateIST(r.travelDate)}{r.isSampleData ? " · Sample review" : ""}</p>
                    </div>
                  );
                })}
              </div>
            </RevealOnScroll>
          )}

          <section id="full-calculator" aria-labelledby="full-calc-heading" className="scroll-mt-[150px] rounded-xl border border-border bg-surface p-6">
            <h2 id="full-calc-heading" className="font-heading text-xl font-bold">Full trip cost breakdown</h2>
            {futureDepartures.length > 0 ? (
              <div className="mt-4">
                <TripCostCalculator tourId={tour.id} tourTitle={tour.title} isInternational={tour.isInternational} departures={futureDepartures} />
              </div>
            ) : (
              <p className="mt-2 text-sm text-foreground-muted">No upcoming departures right now — please check back soon or enquire.</p>
            )}
          </section>
        </div>

        <aside className="h-fit lg:sticky lg:top-[150px]">
          <TourPricePanel tourId={tour.id} tourTitle={tour.title} isInternational={tour.isInternational} departures={futureDepartures} />
        </aside>
      </div>
    </div>
  );
}

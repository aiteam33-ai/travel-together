import Link from "next/link";
import {
  Star, ArrowRight, Compass, Calculator, BadgeIndianRupee, Users, ReceiptText, Wallet, ShieldCheck,
  CreditCard, Clock, ChevronDown,
} from "lucide-react";
import SectionHeading from "./components/landing/SectionHeading";
import { prisma } from "@/lib/db/client";
import { getLeavingSoonByTour } from "@/lib/data/tours";
import TourCard from "./components/TourCard";
import TourImage from "./components/TourImage";
import ScrollRow from "./components/landing/ScrollRow";
import LandingIntro from "./components/landing/LandingIntro";
import WelcomeHero from "./components/landing/WelcomeHero";
import MySocialsTeaser from "./components/landing/MySocialsTeaser";
import RevealOnScroll from "./components/motion/RevealOnScroll";
import StaggerReveal from "./components/motion/StaggerReveal";
import { HOME_FAQ } from "./components/landing/homeFaq";
import JsonLd from "./components/seo/JsonLd";
import { formatDateIST } from "@/lib/pricing/format";
import { BOOKING_AMOUNT_PERCENT, TRAVELLER_TAGS, INDIA_REGIONS, INDIA_REGION_LABELS, TravellerTag, IndiaRegion } from "@/lib/pricing/constants";
import { BUSINESS } from "@/config/business";

// Statically generated but revalidated every 60s: the "leaving soon" row
// shows live seat counts, so it can't be frozen at build time.
export const revalidate = 60;

export const metadata = { alternates: { canonical: "/" } };

const TRAVELLER_TAG_COPY: Record<TravellerTag, { label: string; hint: string }> = {
  FAMILY: { label: "Family", hint: "Trips for every age" },
  HONEYMOON: { label: "Honeymoon", hint: "Just the two of you" },
  SENIOR_CITIZENS: { label: "Senior citizens", hint: "An unhurried pace" },
  WOMEN_ONLY: { label: "Women only", hint: "Women-led groups" },
  PILGRIMAGE: { label: "Pilgrimage", hint: "Yatras and darshan" },
  TREK: { label: "Trek", hint: "Trails and high passes" },
};

type RegionTile = IndiaRegion | "GLOBAL";
const REGION_TILES: RegionTile[] = [...INDIA_REGIONS, "GLOBAL"];

const REGION_LABEL: Record<RegionTile, string> = { ...INDIA_REGION_LABELS, GLOBAL: "Global" };

const REGION_BLURB: Record<RegionTile, string> = {
  NORTH: "Snow, passes & the Char Dham",
  SOUTH: "Backwaters, hills & temples",
  EAST: "Temples, tea & the Bay",
  WEST: "Forts, deserts & beaches",
  NORTHEAST: "Root bridges & monasteries",
  CENTRAL: "Tigers, caves & old capitals",
  ISLANDS: "Coral reefs & quiet beaches",
  GLOBAL: "Asia, Europe & beyond",
};

const regionHref = (r: RegionTile) => (r === "GLOBAL" ? "/destinations" : `/tours?region=${r}`);

// Bento placement for the region mosaic (2 columns on phones, 4 on desktop).
const REGION_SPAN: Partial<Record<RegionTile, string>> = {
  NORTH: "col-span-2 row-span-2",
  GLOBAL: "col-span-2",
};

const STEPS = [
  { Icon: Compass, title: "Pick a trip", body: "Browse by region, the people going, or your budget." },
  { Icon: Calculator, title: "See the full cost", body: "Your city, your travellers, taxes included. The real total." },
  { Icon: BadgeIndianRupee, title: `Book with ${BOOKING_AMOUNT_PERCENT}%`, body: "Pay a quarter to lock your seats; the rest before you travel." },
  { Icon: Users, title: "Travel together", body: "Plan, vote and split costs with your group in My Socials." },
];

const NOTE_STYLE = [
  { tone: "bg-marigold-soft", tilt: "tilt-l" },
  { tone: "bg-accent-soft", tilt: "tilt-r" },
  { tone: "bg-surface", tilt: "tilt-l" },
];

// Example figures for the illustrative receipt (not a live quote).
const SAMPLE_RECEIPT: [string, string][] = [
  ["Package, 2 adults", "₹58,000"],
  ["From your city", "₹6,000"],
  ["GST (5%)", "₹3,200"],
  ["Travel insurance", "₹1,200"],
];

// Italic serif emphasis for one word in a heading.
function Em({ children }: { children: React.ReactNode }) {
  return <em className="not-italic text-sunset">{children}</em>;
}

export default async function HomePage() {
  const [leavingSoon, reviews, photoTours] = await Promise.all([
    getLeavingSoonByTour(8),
    // Sample/seeded reviews are never shown publicly — only real, submitted ones.
    prisma.review.findMany({ where: { isSampleData: false }, orderBy: { createdAt: "desc" }, take: 6, include: { tour: true } }),
    prisma.tour.findMany({ select: { heroImage: true, tags: true, region: true, isInternational: true }, orderBy: { createdAt: "asc" } }),
  ]);

  // One real tour photo per tile, without repeating a photo where possible.
  const used = new Set<string>();
  const pickPhoto = (match: (t: (typeof photoTours)[number]) => boolean) => {
    const t = photoTours.find((x) => match(x) && !used.has(x.heroImage)) ?? photoTours.find(match);
    if (t) used.add(t.heroImage);
    return t?.heroImage ?? null;
  };
  const regionPhotos = Object.fromEntries(
    REGION_TILES.map((r) => [r, pickPhoto((t) => (r === "GLOBAL" ? t.isInternational : !t.isInternational && t.region === r))]),
  ) as Record<RegionTile, string | null>;
  const tagPhotos = Object.fromEntries(
    TRAVELLER_TAGS.map((tag) => [tag, pickPhoto((t) => t.tags.split(",").includes(tag))]),
  ) as Record<TravellerTag, string | null>;

  // Trust badges: only claims that are true right now. GST, Razorpay and
  // support hours appear once they're actually set up.
  const trustBadges = [
    { Icon: ReceiptText, title: "Whole cost upfront", body: "Taxes and your city included" },
    { Icon: Wallet, title: `${BOOKING_AMOUNT_PERCENT}% to book`, body: "The rest before you travel" },
    { Icon: ShieldCheck, title: "Clear cancellation rules", body: "Every slab listed on each tour", href: "/policies/cancellation" },
    ...(BUSINESS.gstin ? [{ Icon: BadgeIndianRupee, title: "GST registered", body: `GSTIN ${BUSINESS.gstin}` }] : []),
    ...(process.env.RAZORPAY_KEY_ID ? [{ Icon: CreditCard, title: "Secure payments", body: "UPI, cards & netbanking via Razorpay" }] : []),
    ...(BUSINESS.supportHours ? [{ Icon: Clock, title: "Real people to talk to", body: BUSINESS.supportHours }] : []),
  ];

  return (
    <div className="flex flex-col gap-20 md:gap-28">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: HOME_FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
        }}
      />

      {/* 1. Hero */}
      <LandingIntro>
        <WelcomeHero />
      </LandingIntro>

      {/* 2. Featured tours */}
      {leavingSoon.length > 0 && (
        <RevealOnScroll as="section">
          <SectionHeading
            eyebrow="Featured trips"
            title={<>Leaving <Em>soon</Em></>}
            subtitle="The next departures with seats open, in India and abroad. If a date is down to its last few seats, the card says so."
            action={{ href: "/tours", label: "All tours" }}
          />
          <ScrollRow stagger>
            {leavingSoon.map(({ tour, departures }) => (
              <div key={tour.id} className="w-72 shrink-0 snap-start">
                <TourCard
                  tourId={tour.id}
                  slug={tour.slug}
                  title={tour.title}
                  heroImage={tour.heroImage}
                  durationDays={tour.durationDays}
                  durationNights={tour.durationNights}
                  cheapestPricePerPerson={departures[0].basePricePerPerson}
                  nextDates={departures.map((d) => d.startDate)}
                  departureOptions={departures.map((d) => ({ id: d.id, startDate: d.startDate, seatsLeft: d.seatsLeft }))}
                  imageSizes="288px"
                  deferImage
                />
              </div>
            ))}
          </ScrollRow>
        </RevealOnScroll>
      )}

      {/* 3. Browse by region */}
      <section>
        <SectionHeading
          eyebrow="Browse by region"
          title={<>Pick a <Em>corner</Em> of the map</>}
          subtitle="Snow in the north, backwaters in the south, tea gardens in the east, or somewhere new abroad. Where to first?"
        />
        <StaggerReveal as="div" className="grid auto-rows-[150px] grid-cols-2 gap-3 md:auto-rows-[190px] md:grid-cols-4 md:gap-4">
          {REGION_TILES.map((region) => {
            const photo = regionPhotos[region];
            return (
              <Link
                key={region}
                href={regionHref(region)}
                className={`group relative block overflow-hidden rounded-2xl bg-ink-soft press-feedback ${REGION_SPAN[region] ?? ""}`}
              >
                {photo && (
                  <TourImage
                    src={photo}
                    alt=""
                    aspect="fill"
                    containerClassName="h-full"
                    deferUntilNear
                    sizes="(max-width: 768px) 100vw, 50vw"
                    imageClassName="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                )}
                <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" aria-hidden="true" />
                <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 text-white md:p-5">
                  <span>
                    <span className={`font-display block font-extrabold leading-tight ${region === "NORTH" ? "text-3xl md:text-4xl" : "text-xl md:text-2xl"}`}>
                      {REGION_LABEL[region]}
                    </span>
                    <span className="mt-1 block text-xs text-white/85 md:text-sm">{REGION_BLURB[region]}</span>
                  </span>
                  <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15 backdrop-blur transition-colors group-hover:bg-white group-hover:text-foreground sm:flex">
                    <ArrowRight size={16} aria-hidden="true" />
                  </span>
                </span>
              </Link>
            );
          })}
        </StaggerReveal>
      </section>

      {/* 4. Browse by traveller type */}
      <section>
        <SectionHeading
          eyebrow="Browse by traveller"
          title={<>Who&apos;s coming <Em>along?</Em></>}
          subtitle="Grandparents, honeymooners, a gang of college friends. Start with your people and we'll show trips that suit them."
        />
        <StaggerReveal as="div" className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-6">
          {TRAVELLER_TAGS.map((tag) => {
            const copy = TRAVELLER_TAG_COPY[tag];
            const photo = tagPhotos[tag];
            return (
              <Link
                key={tag}
                href={tag === "TREK" ? "/tours?category=TREK" : `/tours?tag=${tag}`}
                className="group relative block aspect-[3/4] overflow-hidden rounded-2xl bg-ink-soft press-feedback"
              >
                {photo && (
                  <TourImage
                    src={photo}
                    alt=""
                    aspect="fill"
                    containerClassName="h-full"
                    deferUntilNear
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 240px"
                    imageClassName="object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                  />
                )}
                <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" aria-hidden="true" />
                <span className="absolute inset-x-0 bottom-0 p-4 text-white">
                  <span className="font-display block text-xl font-extrabold leading-tight">{copy.label}</span>
                  <span className="mt-0.5 block text-xs text-white/80">{copy.hint}</span>
                </span>
              </Link>
            );
          })}
        </StaggerReveal>
      </section>

      {/* 5. How it works */}
      <section>
        <SectionHeading
          eyebrow="How it works"
          title={<>Four steps, <Em>no</Em> phone tag</>}
          subtitle="From “we should go somewhere” to packed bags, without waiting on a callback for a quote."
        />
        <StaggerReveal as="ol" className="relative grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {STEPS.map(({ Icon, title, body }, i) => (
            <li key={title} className="relative flex gap-4 lg:flex-col lg:gap-5">
              {/* dashed connector between steps (desktop) */}
              {i < STEPS.length - 1 && (
                <span className="absolute left-16 right-0 top-7 hidden border-t-2 border-dashed border-border lg:block" aria-hidden="true" />
              )}
              <span className="relative z-10 flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-accent text-white shadow-[var(--shadow-soft)]">
                <Icon size={24} aria-hidden="true" />
                <span className="font-hand absolute -right-3 -top-3 flex h-7 w-7 items-center justify-center rounded-full bg-marigold text-lg leading-none text-white">
                  {i + 1}
                </span>
              </span>
              <span>
                <span className="font-display block text-xl font-extrabold leading-snug">{title}</span>
                <span className="mt-1 block leading-relaxed text-foreground-muted">{body}</span>
              </span>
            </li>
          ))}
        </StaggerReveal>
      </section>

      {/* 6. Calculator teaser */}
      <RevealOnScroll as="section" className="relative overflow-hidden rounded-3xl bg-accent-deep p-8 text-white md:p-14">
        <div className="absolute -right-10 -top-10 h-56 w-56 rounded-full bg-white/10 blur-3xl" aria-hidden="true" />
        <div className="absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-marigold/25 blur-3xl" aria-hidden="true" />
        <div className="relative grid items-center gap-10 md:grid-cols-[1.3fr_1fr]">
          <div>
            <p className="font-heading text-xs font-bold uppercase tracking-[0.2em] text-white/80">Trip cost calculator</p>
            <h2 className="font-display mt-3 text-3xl font-extrabold leading-[1.1] md:text-5xl">
              The whole trip cost. <em className="not-italic text-sunset">Before</em> you call anyone.
            </h2>
            <p className="mt-4 max-w-xl leading-relaxed text-white/90 md:text-lg">
              You know how it goes: the ad says ₹19,999, then come the taxes, transfers and &ldquo;extras&rdquo;. Here you
              add your travellers and your city, and see the real total straight away.
            </p>
            <Link
              href="/trip-cost-calculator"
              className="group mt-7 inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-white px-7 font-semibold text-accent-deep shadow-lg shadow-black/10 press-feedback hover:bg-white/90"
            >
              Work out my trip cost
              <ArrowRight size={18} aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
          </div>

          {/* Illustrative receipt — example figures, not a live quote */}
          <div className="tilt-r mx-auto w-full max-w-xs rounded-2xl bg-surface p-6 text-foreground shadow-2xl" aria-hidden="true">
            <p className="font-hand text-2xl text-accent">for example…</p>
            <dl className="mt-3 space-y-2 text-sm">
              {SAMPLE_RECEIPT.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4">
                  <dt className="text-foreground-muted">{k}</dt>
                  <dd className="font-medium tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="my-4 border-t border-dashed border-border" />
            <div className="flex items-baseline justify-between">
              <span className="font-semibold">You pay</span>
              <span className="font-display text-2xl font-extrabold tabular-nums">₹68,400</span>
            </div>
            <p className="mt-2 text-xs text-foreground-muted">That&apos;s it. No surprises at the end.</p>
          </div>
        </div>
      </RevealOnScroll>

      {/* 7. Plan with your group */}
      <MySocialsTeaser />

      {/* 8. Reviews */}
      <section>
        <SectionHeading
          eyebrow="In their words"
          title={<>What travellers <Em>say</Em></>}
          subtitle="Only real reviews from people who travelled with us. Never sample or made-up ones."
        />
        {reviews.length > 0 ? (
          <ScrollRow>
            {reviews.map((r) => (
              <div key={r.id} className="w-80 shrink-0 snap-start rounded-2xl border border-border bg-surface p-6 card-hover">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-bold text-white">
                    {r.name.charAt(0).toUpperCase()}
                  </span>
                  <div>
                    <p className="text-sm font-semibold">
                      {r.name} {r.verifiedBooking && <span className="ml-1 rounded bg-success/10 px-1.5 py-0.5 text-xs font-medium text-success">Verified booking</span>}
                    </p>
                    <div className="flex items-center gap-0.5 text-marigold" aria-hidden="true">
                      {Array.from({ length: r.rating }).map((_, i) => <Star key={i} size={12} fill="currentColor" strokeWidth={0} />)}
                    </div>
                  </div>
                </div>
                <p className="font-display mt-3 text-lg leading-snug">&ldquo;{r.text}&rdquo;</p>
                <p className="mt-2 text-xs text-foreground-muted">{r.tour.title} · {formatDateIST(r.travelDate)}</p>
              </div>
            ))}
          </ScrollRow>
        ) : (
          <div className="tilt-l relative mx-auto grid max-w-3xl gap-6 rounded-2xl border border-border bg-surface p-7 shadow-[var(--shadow-soft)] md:grid-cols-[1.4fr_1fr] md:p-10">
            {/* postage stamp */}
            <span className="absolute right-5 top-5 flex h-16 w-14 flex-col items-center justify-center gap-0.5 rounded-sm border-2 border-dashed border-marigold text-marigold-ink" aria-hidden="true">
              <Star size={18} />
              <span className="font-hand text-base leading-none">first!</span>
            </span>
            <div className="pr-16 md:border-r md:border-dashed md:border-border md:pr-8">
              <p className="font-hand text-3xl text-accent">Wish you were here…</p>
              <p className="font-display mt-3 text-2xl font-extrabold leading-snug">Your postcard could be the first one on this wall.</p>
              <p className="mt-3 text-sm leading-relaxed text-foreground-muted">
                We only show reviews from real travellers. Take a trip with us, then tell everyone how it went.
              </p>
            </div>
            <div className="flex flex-col justify-end gap-4">
              <span className="h-px bg-border" aria-hidden="true" />
              <span className="h-px bg-border" aria-hidden="true" />
              <Link href="/tours" className="group inline-flex items-center gap-1.5 font-semibold text-accent">
                Find your trip
                <ArrowRight size={16} aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* 9. Trust badges */}
      <RevealOnScroll as="section" aria-label="Why book with us">
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {trustBadges.map(({ Icon, title, body, href }) => {
            const inner = (
              <>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
                  <Icon size={20} aria-hidden="true" />
                </span>
                <span>
                  <span className="block font-semibold">{title}</span>
                  <span className="block text-sm text-foreground-muted">{body}</span>
                </span>
              </>
            );
            return (
              <li key={title}>
                {href ? (
                  <Link href={href} className="flex h-full items-center gap-3 rounded-2xl border border-border bg-surface p-4 transition-colors hover:border-accent">
                    {inner}
                  </Link>
                ) : (
                  <div className="flex h-full items-center gap-3 rounded-2xl border border-border bg-surface p-4">{inner}</div>
                )}
              </li>
            );
          })}
        </ul>
      </RevealOnScroll>

      {/* 10. FAQ */}
      <section>
        <SectionHeading
          eyebrow="Questions families ask us"
          title={<>Fair <Em>questions</Em>, straight answers</>}
          subtitle="The things people want to know before they hand over a booking amount."
          action={{ href: "/faqs", label: "All FAQs" }}
        />
        <StaggerReveal as="div" className="grid grid-cols-1 gap-8 pt-3 md:grid-cols-3">
          {HOME_FAQ.slice(0, 3).map((item, i) => (
            <div key={item.q} className={`${NOTE_STYLE[i].tilt} relative rounded-2xl ${NOTE_STYLE[i].tone} p-7 pt-9 shadow-[var(--shadow-soft)]`}>
              {/* a strip of tape holding the note down */}
              <span className="absolute -top-3 left-1/2 h-6 w-24 -translate-x-1/2 rotate-[-3deg] rounded-sm bg-white/70 shadow-sm" aria-hidden="true" />
              <h3 className="font-display text-xl font-extrabold leading-snug">{item.q}</h3>
              <p className="mt-3 leading-relaxed text-foreground-muted">{item.a}</p>
            </div>
          ))}
        </StaggerReveal>
        <div className="mx-auto mt-10 max-w-3xl divide-y divide-border rounded-2xl border border-border bg-surface">
          {HOME_FAQ.slice(3).map((item) => (
            <details key={item.q} className="group px-5 py-1 md:px-7">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 font-semibold [&::-webkit-details-marker]:hidden">
                {item.q}
                <ChevronDown size={18} aria-hidden="true" className="shrink-0 text-accent transition-transform duration-200 group-open:rotate-180" />
              </summary>
              <p className="pb-4 leading-relaxed text-foreground-muted">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* 11. Final CTA */}
      <RevealOnScroll
        as="section"
        className="relative overflow-hidden rounded-3xl border border-border bg-surface px-7 py-12 text-center shadow-[var(--shadow-soft)] md:px-14 md:py-16"
      >
        <div className="absolute -left-16 -top-16 h-56 w-56 rounded-full bg-marigold/15 blur-3xl" aria-hidden="true" />
        <div className="absolute -bottom-16 -right-16 h-56 w-56 rounded-full bg-accent/10 blur-3xl" aria-hidden="true" />
        <div className="relative mx-auto max-w-2xl">
          <p className="font-display text-2xl leading-snug md:text-3xl">
            &ldquo;Planning a trip with family shouldn&apos;t take a 200-message WhatsApp group and three phone calls just to
            find out the price.&rdquo;
          </p>
          <p className="font-hand mt-3 text-2xl text-marigold-ink">— so we fixed that</p>
          <h2 className="font-display mt-8 text-4xl font-extrabold leading-[1.05] tracking-tight md:text-5xl">
            Your next trip is <Em>one tap</Em> away.
          </h2>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              href="/tours"
              className="group inline-flex min-h-12 items-center gap-2 rounded-full bg-accent px-7 font-semibold text-white press-feedback hover:bg-accent-strong"
            >
              Find your trip
              <ArrowRight size={18} aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
            <Link
              href="/my-socials"
              className="inline-flex min-h-12 items-center gap-2 rounded-full border border-border px-7 font-semibold press-feedback hover:border-accent hover:text-accent"
            >
              <Users size={18} aria-hidden="true" />
              Plan with your group
            </Link>
          </div>
        </div>
      </RevealOnScroll>
    </div>
  );
}

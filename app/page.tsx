import Link from "next/link";
import { Star, ArrowRight, Plane } from "lucide-react";
import SectionHeading from "./components/landing/SectionHeading";
import { prisma } from "@/lib/db/client";
import { getTourCounts, getLeavingSoonByTour, getFeaturedInternationalTours } from "@/lib/data/tours";
import TourCard from "./components/TourCard";
import TourImage from "./components/TourImage";
import ScrollRow from "./components/landing/ScrollRow";
import LandingIntro from "./components/landing/LandingIntro";
import WelcomeHero from "./components/landing/WelcomeHero";
import MySocialsTeaser from "./components/landing/MySocialsTeaser";
import RevealOnScroll from "./components/motion/RevealOnScroll";
import StaggerReveal from "./components/motion/StaggerReveal";
import CountUp from "./components/motion/CountUp";
import Marquee from "./components/animations/Marquee";
import { formatDateIST } from "@/lib/pricing/format";
import { TRAVELLER_TAGS, DEPARTURE_CITIES, DEPARTURE_CITY_LABELS, INDIA_REGIONS, INDIA_REGION_LABELS, TravellerTag, IndiaRegion } from "@/lib/pricing/constants";

// Statically generated (no per-request DB round-trip) but revalidated every
// 60s — seat counts and "filling fast" departures shown here are live
// inventory, so this can't be frozen at build time forever like a pure
// marketing page; ISR keeps it fast while staying reasonably fresh.
export const revalidate = 60;

const TRAVELLER_TAG_COPY: Record<TravellerTag, { label: string; hint: string }> = {
  FAMILY: { label: "Family", hint: "Trips for every age" },
  HONEYMOON: { label: "Honeymoon", hint: "Just the two of you" },
  SENIOR_CITIZENS: { label: "Senior citizens", hint: "An unhurried pace" },
  WOMEN_ONLY: { label: "Women only", hint: "Women-led groups" },
  PILGRIMAGE: { label: "Pilgrimage", hint: "Yatras and darshan" },
  TREK: { label: "Trek", hint: "Trails and high passes" },
};

const REGION_BLURB: Record<IndiaRegion, string> = {
  NORTH: "Snow, passes & the Char Dham",
  SOUTH: "Backwaters, hills & temples",
  EAST: "Temples, tea & the Bay",
  WEST: "Forts, deserts & beaches",
  NORTHEAST: "Root bridges & monasteries",
  CENTRAL: "Tigers, caves & old capitals",
  ISLANDS: "Coral reefs & quiet beaches",
};

// Bento placement for the region mosaic.
const REGION_SPAN: Partial<Record<IndiaRegion, string>> = {
  NORTH: "col-span-2 row-span-2",
  CENTRAL: "md:col-span-2",
  ISLANDS: "col-span-2",
};

const FAQ_NOTES = [
  {
    q: "Is it safe for solo women travellers?",
    a: "Our women-only departures have a woman tour manager and all-women local support staff, start to finish.",
    tone: "bg-marigold-soft",
    tilt: "tilt-l",
  },
  {
    q: "What if my parents can't walk much?",
    a: "Senior-citizen departures mean fewer hotel changes, shorter drives and a slower, gentler day.",
    tone: "bg-accent-soft",
    tilt: "tilt-r",
  },
  {
    q: "Why is your price higher than an ad I saw?",
    a: "Because ours is the whole thing: taxes, your departure city and add-ons included. No surprise extras later.",
    tone: "bg-surface",
    tilt: "tilt-l",
  },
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
  return <em className="font-display italic text-accent">{children}</em>;
}

export default async function HomePage() {
  const [{ tourCount, departureCount }, leavingSoon, worldTours, reviews, photoTours] = await Promise.all([
    getTourCounts(),
    getLeavingSoonByTour(6, false),
    getFeaturedInternationalTours(6),
    // Sample/seeded reviews are never shown publicly — only real, submitted
    // reviews. See the "What travellers say" section below for the empty state.
    prisma.review.findMany({ where: { isSampleData: false }, orderBy: { createdAt: "desc" }, take: 6, include: { tour: true } }),
    prisma.tour.findMany({ select: { heroImage: true, tags: true, region: true, isInternational: true }, orderBy: { createdAt: "asc" } }),
  ]);

  // One real tour photo per traveller type and per region, without repeating
  // a photo between tiles where possible.
  const used = new Set<string>();
  const pickPhoto = (match: (t: (typeof photoTours)[number]) => boolean) => {
    const t = photoTours.find((x) => match(x) && !used.has(x.heroImage)) ?? photoTours.find(match);
    if (t) used.add(t.heroImage);
    return t?.heroImage ?? null;
  };
  const tagPhotos = Object.fromEntries(
    TRAVELLER_TAGS.map((tag) => [tag, pickPhoto((t) => t.tags.split(",").includes(tag))]),
  ) as Record<TravellerTag, string | null>;
  const regionPhotos = Object.fromEntries(
    INDIA_REGIONS.map((r) => [r, pickPhoto((t) => !t.isInternational && t.region === r)]),
  ) as Record<IndiaRegion, string | null>;

  return (
    <div className="flex flex-col gap-20 md:gap-28">
      <LandingIntro>
        <WelcomeHero />
      </LandingIntro>

      {leavingSoon.length > 0 && (
        <RevealOnScroll as="section">
          <SectionHeading
            eyebrow="Going soon"
            title={<>Leaving <Em>soon</Em></>}
            subtitle="The next departures with seats open. If a date is down to its last few seats, the card says so."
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
                />
              </div>
            ))}
          </ScrollRow>
        </RevealOnScroll>
      )}

      {worldTours.length > 0 && (
        <RevealOnScroll as="section">
          <SectionHeading
            eyebrow="Beyond India"
            title={<>Somewhere <Em>new</Em> this year?</>}
            subtitle="Same honest pricing abroad: the full cost upfront, taxes spelled out, not just a joining fare."
            action={{ href: "/destinations", label: "See all destinations" }}
          />
          <Marquee durationSeconds={38}>
            {worldTours.map(({ tour, futureDepartures, cheapestPricePerPerson }) => (
              <div key={tour.id} className="w-72 shrink-0">
                <TourCard
                  tourId={tour.id}
                  slug={tour.slug}
                  title={tour.title}
                  heroImage={tour.heroImage}
                  durationDays={tour.durationDays}
                  durationNights={tour.durationNights}
                  cheapestPricePerPerson={cheapestPricePerPerson}
                  nextDates={futureDepartures.slice(0, 3).map((d) => d.startDate)}
                />
              </div>
            ))}
          </Marquee>
        </RevealOnScroll>
      )}

      <MySocialsTeaser />

      <section>
        <SectionHeading
          eyebrow="Find your kind of trip"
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
                href={`/tours?tag=${tag}`}
                className="group relative block aspect-[3/4] overflow-hidden rounded-2xl bg-ink-soft press-feedback"
              >
                {photo && (
                  <TourImage
                    src={photo}
                    alt=""
                    aspect="fill"
                    containerClassName="h-full"
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 240px"
                    imageClassName="object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                  />
                )}
                <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" aria-hidden="true" />
                <span className="absolute inset-x-0 bottom-0 p-4 text-white">
                  <span className="font-display block text-xl font-semibold leading-tight">{copy.label}</span>
                  <span className="mt-0.5 block text-xs text-white/80">{copy.hint}</span>
                </span>
              </Link>
            );
          })}
        </StaggerReveal>
      </section>

      <section>
        <SectionHeading
          eyebrow="Across India"
          title={<>Pick a <Em>corner</Em> of India</>}
          subtitle="Snow in the north, backwaters in the south, tea gardens in the east. Where to first?"
        />
        <StaggerReveal as="div" className="grid auto-rows-[150px] grid-cols-2 gap-3 md:auto-rows-[190px] md:grid-cols-4 md:gap-4">
          {INDIA_REGIONS.map((region) => {
            const photo = regionPhotos[region];
            return (
              <Link
                key={region}
                href={`/tours?region=${region}`}
                className={`group relative block overflow-hidden rounded-2xl bg-ink-soft press-feedback ${REGION_SPAN[region] ?? ""}`}
              >
                {photo && (
                  <TourImage
                    src={photo}
                    alt=""
                    aspect="fill"
                    containerClassName="h-full"
                    sizes="(max-width: 768px) 100vw, 50vw"
                    imageClassName="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                )}
                <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" aria-hidden="true" />
                <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 text-white md:p-5">
                  <span>
                    <span className={`font-display block font-semibold leading-tight ${region === "NORTH" ? "text-3xl md:text-4xl" : "text-xl md:text-2xl"}`}>
                      {INDIA_REGION_LABELS[region]}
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

      <section>
        <SectionHeading
          eyebrow="Start close to home"
          title={<>Where are you <Em>starting</Em> from?</>}
          subtitle="Prices change with your departure city, so pick yours and we'll show what leaves from there."
        />
        <StaggerReveal as="div" className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {DEPARTURE_CITIES.filter((c) => c !== "JOIN_AT_DESTINATION").map((city) => (
            <Link
              key={city}
              href={`/tours?city=${city}`}
              className="ticket group flex min-h-14 items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-surface px-4 text-sm font-semibold press-feedback transition-colors hover:border-accent hover:bg-accent-soft hover:text-accent-strong"
            >
              <Plane size={14} aria-hidden="true" className="text-marigold transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              {DEPARTURE_CITY_LABELS[city]}
            </Link>
          ))}
        </StaggerReveal>
      </section>

      <RevealOnScroll as="section" className="relative overflow-hidden rounded-3xl bg-accent-deep p-8 text-white md:p-14">
        <div className="absolute -right-10 -top-10 h-56 w-56 rounded-full bg-white/10 blur-3xl" aria-hidden="true" />
        <div className="absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-marigold/25 blur-3xl" aria-hidden="true" />
        <div className="relative grid items-center gap-10 md:grid-cols-[1.3fr_1fr]">
          <div>
            <p className="font-heading text-xs font-bold uppercase tracking-[0.2em] text-white/80">Trip cost calculator</p>
            <h2 className="font-display mt-3 text-3xl font-semibold leading-[1.1] md:text-5xl">
              The whole trip cost. <em className="italic text-marigold">Before</em> you call anyone.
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
              <span className="font-display text-2xl font-semibold tabular-nums">₹68,400</span>
            </div>
            <p className="mt-2 text-xs text-foreground-muted">That&apos;s it. No surprises at the end.</p>
          </div>
        </div>
      </RevealOnScroll>

      <section>
        <SectionHeading
          eyebrow="Questions families ask us"
          title={<>Fair <Em>questions</Em>, straight answers</>}
          subtitle="The things people want to know before they hand over a booking amount."
        />
        <StaggerReveal as="div" className="grid grid-cols-1 gap-8 pt-3 md:grid-cols-3">
          {FAQ_NOTES.map((item) => (
            <div key={item.q} className={`${item.tilt} relative rounded-2xl ${item.tone} p-7 pt-9 shadow-[var(--shadow-soft)]`}>
              {/* a strip of tape holding the note down */}
              <span className="absolute -top-3 left-1/2 h-6 w-24 -translate-x-1/2 rotate-[-3deg] rounded-sm bg-white/70 shadow-sm" aria-hidden="true" />
              <h3 className="font-display text-xl font-semibold leading-snug">{item.q}</h3>
              <p className="mt-3 leading-relaxed text-foreground-muted">{item.a}</p>
            </div>
          ))}
        </StaggerReveal>
      </section>

      <RevealOnScroll
        as="section"
        className="mx-auto w-full max-w-3xl rounded-3xl border border-border bg-surface px-7 py-10 text-center shadow-[var(--shadow-soft)] md:px-14 md:py-14"
      >
        <p className="font-heading text-xs font-bold uppercase tracking-[0.2em] text-accent">A note from us</p>
        <p className="font-display mt-5 text-2xl leading-snug md:text-3xl">
          &ldquo;Planning a trip with family shouldn&apos;t take a 200-message WhatsApp group and three phone calls just to
          find out the price. So we built a place where you see <em className="italic text-accent">the whole cost upfront</em>,
          and plan it together.&rdquo;
        </p>
        <p className="mt-5 text-foreground-muted">Wherever you&apos;re headed, we hope it&apos;s with your favourite people.</p>
        <p className="font-hand mt-4 text-3xl text-marigold">— the Parikrama team</p>
      </RevealOnScroll>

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
            <span className="absolute right-5 top-5 flex h-16 w-14 flex-col items-center justify-center gap-0.5 rounded-sm border-2 border-dashed border-marigold text-marigold" aria-hidden="true">
              <Star size={18} />
              <span className="font-hand text-base leading-none">first!</span>
            </span>
            <div className="pr-16 md:border-r md:border-dashed md:border-border md:pr-8">
              <p className="font-hand text-3xl text-accent">Wish you were here…</p>
              <p className="font-display mt-3 text-2xl font-semibold leading-snug">Your postcard could be the first one on this wall.</p>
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

      <RevealOnScroll as="section" className="rounded-3xl border border-border bg-surface p-8 md:p-12">
        <p className="font-heading text-center text-xs font-bold uppercase tracking-[0.2em] text-accent">Parikrama in numbers</p>
        <div className="mt-8 grid grid-cols-1 gap-8 text-center sm:grid-cols-3 sm:divide-x sm:divide-border">
          {[
            { value: tourCount, suffix: "", label: "tours to choose from" },
            { value: departureCount, suffix: "", label: "upcoming departures" },
            { value: DEPARTURE_CITIES.filter((c) => c !== "JOIN_AT_DESTINATION").length, suffix: "", label: "cities you can leave from" },
          ].map((stat) => (
            <div key={stat.label} className="flex flex-col items-center gap-1">
              <CountUp value={stat.value} suffix={stat.suffix} className="font-display text-5xl font-semibold text-accent md:text-6xl" />
              <span className="text-sm text-foreground-muted">{stat.label}</span>
            </div>
          ))}
        </div>
      </RevealOnScroll>
    </div>
  );
}

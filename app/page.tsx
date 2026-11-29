import Link from "next/link";
import {
  Users, Heart, Armchair, Sparkles, Landmark, Mountain,
  Snowflake, Waves, Sunrise, Sunset, TreePine, Building2, Palmtree,
  ShieldCheck, Accessibility, Calculator, Star, MapPin, CalendarCheck, ArrowRight,
} from "lucide-react";
import SectionHeading from "./components/landing/SectionHeading";
import { prisma } from "@/lib/db/client";
import { getTourCounts, getFastFillingDeparturesByTour, getFeaturedInternationalTours } from "@/lib/data/tours";
import TourCard from "./components/TourCard";
import ScrollRow from "./components/landing/ScrollRow";
import LandingIntro from "./components/landing/LandingIntro";
import WelcomeHero from "./components/landing/WelcomeHero";
import MySocialsTeaser from "./components/landing/MySocialsTeaser";
import RevealOnScroll from "./components/motion/RevealOnScroll";
import StaggerReveal from "./components/motion/StaggerReveal";
import CountUp from "./components/motion/CountUp";
import Marquee from "./components/animations/Marquee";
import ScrollWordHighlight from "./components/animations/ScrollWordHighlight";
import { formatDateIST } from "@/lib/pricing/format";
import { TRAVELLER_TAGS, DEPARTURE_CITIES, DEPARTURE_CITY_LABELS, INDIA_REGIONS, INDIA_REGION_LABELS, TravellerTag, IndiaRegion } from "@/lib/pricing/constants";

// Statically generated (no per-request DB round-trip) but revalidated every
// 60s — seat counts and "filling fast" departures shown here are live
// inventory, so this can't be frozen at build time forever like a pure
// marketing page; ISR keeps it fast while staying reasonably fresh.
export const revalidate = 60;

const TRAVELLER_TAG_ICONS: Record<TravellerTag, React.ElementType> = {
  FAMILY: Users,
  HONEYMOON: Heart,
  SENIOR_CITIZENS: Armchair,
  WOMEN_ONLY: Sparkles,
  PILGRIMAGE: Landmark,
  TREK: Mountain,
};

const TRAVELLER_TAG_COPY: Record<TravellerTag, { label: string; hint: string }> = {
  FAMILY: { label: "Family", hint: "Trips for every age" },
  HONEYMOON: { label: "Honeymoon", hint: "Just the two of you" },
  SENIOR_CITIZENS: { label: "Senior citizens", hint: "An unhurried pace" },
  WOMEN_ONLY: { label: "Women only", hint: "Women-led groups" },
  PILGRIMAGE: { label: "Pilgrimage", hint: "Yatras and darshan" },
  TREK: { label: "Trek", hint: "Trails and high passes" },
};

// Shared tile look for the "browse by" grids: lifts on hover, icon chip fills.
const TILE =
  "group flex flex-col items-center gap-2 rounded-2xl border border-border bg-surface p-5 text-center card-hover press-feedback hover:border-accent/50";
const TILE_ICON =
  "flex h-11 w-11 items-center justify-center rounded-full bg-accent-soft text-accent transition-all duration-300 group-hover:scale-110 group-hover:bg-accent group-hover:text-white";

const REGION_ICONS: Record<IndiaRegion, React.ElementType> = {
  NORTH: Snowflake,
  SOUTH: Waves,
  EAST: Sunrise,
  WEST: Sunset,
  NORTHEAST: TreePine,
  CENTRAL: Building2,
  ISLANDS: Palmtree,
};

export default async function HomePage() {
  const [{ tourCount, departureCount, travellersServed }, fastFilling, worldTours, reviews] = await Promise.all([
    getTourCounts(),
    getFastFillingDeparturesByTour(6, false),
    getFeaturedInternationalTours(6),
    // Sample/seeded reviews are never shown publicly — only real, submitted
    // reviews. See the "What travellers say" section below for the empty state.
    prisma.review.findMany({ where: { isSampleData: false }, orderBy: { createdAt: "desc" }, take: 6, include: { tour: true } }),
  ]);

  return (
    <div className="flex flex-col gap-16 md:gap-24">
      <LandingIntro>
        <WelcomeHero />
      </LandingIntro>

      {fastFilling.length > 0 && (
        <RevealOnScroll as="section">
          <SectionHeading
            eyebrow="Going soon"
            title="Seats are running out"
            subtitle="These departures are down to their last few seats — pick your date before someone else does."
            action={{ href: "/tours", label: "All tours" }}
          />
          <ScrollRow stagger>
            {fastFilling.map(({ tour, departures }) => (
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
            title="Explore the world"
            subtitle="International escapes, priced the same honest way — the full cost upfront, not just the joining fare."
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
          title="Who's travelling?"
          subtitle="Honeymooners, grandparents, a group of friends — start with the people going, and we'll show trips that suit them."
        />
        <StaggerReveal as="div" className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {TRAVELLER_TAGS.map((tag) => {
            const Icon = TRAVELLER_TAG_ICONS[tag];
            const copy = TRAVELLER_TAG_COPY[tag];
            return (
              <Link key={tag} href={`/tours?tag=${tag}`} className={TILE}>
                <span className={TILE_ICON}>
                  <Icon size={20} aria-hidden="true" />
                </span>
                <span className="text-sm font-semibold">{copy.label}</span>
                <span className="text-xs text-foreground-muted">{copy.hint}</span>
              </Link>
            );
          })}
        </StaggerReveal>
      </section>

      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-accent-soft via-surface to-surface p-6 md:p-10">
        <div className="absolute -left-16 -bottom-16 h-56 w-56 rounded-full bg-accent/10 blur-3xl" aria-hidden="true" />
        <div className="relative">
          <SectionHeading
            eyebrow="Across India"
            title="Pick a corner of India"
            subtitle="From Himalayan snow to island beaches — choose a region and see every tour that goes there."
          />
          <StaggerReveal as="div" className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-7">
            {INDIA_REGIONS.map((region) => {
              const Icon = REGION_ICONS[region];
              return (
                <Link key={region} href={`/tours?region=${region}`} className={`${TILE} bg-surface-raised`}>
                  <span className={TILE_ICON}>
                    <Icon size={20} aria-hidden="true" />
                  </span>
                  <span className="text-sm font-semibold">{INDIA_REGION_LABELS[region]}</span>
                </Link>
              );
            })}
          </StaggerReveal>
        </div>
      </section>

      <section>
        <SectionHeading
          eyebrow="Start close to home"
          title="Leaving from your city"
          subtitle="Pick the city you're starting from and see the tours — and prices — that leave from there."
        />
        <StaggerReveal as="div" className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {DEPARTURE_CITIES.filter((c) => c !== "JOIN_AT_DESTINATION").map((city) => (
            <Link
              key={city}
              href={`/tours?city=${city}`}
              className="group flex min-h-12 items-center justify-center gap-1.5 rounded-full border border-border bg-surface px-4 text-sm font-semibold press-feedback transition-colors hover:border-accent hover:bg-accent-soft hover:text-accent-strong"
            >
              <MapPin size={14} aria-hidden="true" className="text-accent transition-transform duration-200 group-hover:-translate-y-0.5" />
              {DEPARTURE_CITY_LABELS[city]}
            </Link>
          ))}
        </StaggerReveal>
      </section>

      <RevealOnScroll as="section" className="relative overflow-hidden rounded-3xl bg-accent p-8 text-white md:p-12">
        <div className="absolute -right-10 -top-10 h-56 w-56 rounded-full bg-white/10 blur-3xl" aria-hidden="true" />
        <div className="absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-white/5 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-xl">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
              <Calculator size={24} aria-hidden="true" />
            </span>
            <p className="font-heading mt-4 text-xs font-bold uppercase tracking-[0.18em] text-white/80">Trip expense calculator</p>
            <h2 className="font-heading mt-2 text-2xl font-bold leading-tight md:text-3xl">The whole trip cost. Before you call anyone.</h2>
            <ScrollWordHighlight
              className="mt-3 text-white/90"
              text={
                "Most “starts from” prices grow once you call. Ours doesn't have to — add your travellers, your departure city and your add-ons, and see the real total, taxes and your own estimated spending, split out clearly, before you book."
              }
            />
          </div>
          <Link
            href="/trip-cost-calculator"
            className="group inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-white px-7 font-semibold text-accent-strong shadow-lg shadow-black/10 press-feedback hover:bg-white/90"
          >
            Work out my trip cost
            <ArrowRight size={18} aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1" />
          </Link>
        </div>
      </RevealOnScroll>

      <section>
        <SectionHeading
          eyebrow="Questions families ask us"
          title="Why travel with us"
          subtitle="The things people want to know before they hand over a booking amount — answered straight."
        />
        <StaggerReveal as="div" className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {[
            { icon: ShieldCheck, q: "Is it safe for solo women travellers?", a: "Our women-only departures carry a woman tour manager and all-women local support staff, start to finish." },
            { icon: Accessibility, q: "What if my parents can't walk long distances?", a: "Senior-citizen departures use fewer hotel changes, shorter drive segments, and a slower daily pace." },
            { icon: Calculator, q: "Why does the price look higher than an ad I saw?", a: "Our price panel and calculator show the full door-to-door cost up front, including taxes — not just a joining fare." },
          ].map((item) => (
            <div key={item.q} className="group flex flex-col rounded-2xl border border-border bg-surface p-6 card-hover hover:border-accent/50">
              <span className={TILE_ICON}>
                <item.icon size={20} aria-hidden="true" />
              </span>
              <h3 className="font-heading mt-4 text-lg font-semibold leading-snug">{item.q}</h3>
              <p className="mt-2 text-sm leading-relaxed text-foreground-muted">{item.a}</p>
            </div>
          ))}
        </StaggerReveal>
      </section>

      <section>
        <SectionHeading
          eyebrow="In their words"
          title="What travellers say"
          subtitle="Real reviews left by travellers — never sample or made-up ones."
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
                    <div className="flex items-center gap-0.5 text-accent" aria-hidden="true">
                      {Array.from({ length: r.rating }).map((_, i) => <Star key={i} size={12} fill="currentColor" strokeWidth={0} />)}
                    </div>
                  </div>
                </div>
                <p className="mt-3 text-sm">{r.text}</p>
                <p className="mt-2 text-xs text-foreground-muted">{r.tour.title} · {formatDateIST(r.travelDate)}</p>
              </div>
            ))}
          </ScrollRow>
        ) : (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-surface px-6 py-12 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-accent">
              <Star size={22} aria-hidden="true" />
            </span>
            <p className="font-heading mt-4 text-lg font-semibold">Your story could be the first one here</p>
            <p className="mt-1 max-w-md text-sm text-foreground-muted">
              We only show reviews from real travellers. Take a trip with us, and tell everyone how it went.
            </p>
            <Link href="/tours" className="group mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-accent">
              Find your trip
              <ArrowRight size={16} aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
          </div>
        )}
      </section>

      <RevealOnScroll as="section" className="rounded-3xl border border-border bg-surface p-8 md:p-12">
        <p className="font-heading text-center text-xs font-bold uppercase tracking-[0.18em] text-accent">Parikrama in numbers</p>
        <div className="mt-8 grid grid-cols-1 gap-8 text-center sm:grid-cols-3 sm:divide-x sm:divide-border">
          {[
            { icon: MapPin, value: tourCount, suffix: "", label: "tours to choose from" },
            { icon: CalendarCheck, value: departureCount, suffix: "", label: "upcoming departures" },
            { icon: Users, value: travellersServed, suffix: "+", label: "seats booked so far" },
          ].map((stat) => (
            <div key={stat.label} className="flex flex-col items-center gap-2">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-accent-soft text-accent">
                <stat.icon size={22} aria-hidden="true" />
              </span>
              <CountUp value={stat.value} suffix={stat.suffix} className="font-heading text-4xl font-extrabold text-accent" />
              <span className="text-sm text-foreground-muted">{stat.label}</span>
            </div>
          ))}
        </div>
      </RevealOnScroll>
    </div>
  );
}

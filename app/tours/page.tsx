import Link from "next/link";
import { X, SearchX } from "lucide-react";
import { listToursForListing, getTrekCategoryFacets } from "@/lib/data/tours";
import type { Season } from "@/lib/trek/seasons";
import SortSelect from "../components/SortSelect";
import FilterRail from "../components/listing/FilterRail";
import ResultsGrid from "../components/listing/ResultsGrid";
import TreksByCategories from "../components/listing/TreksByCategories";
import { activeFilterChips, cleanParams } from "@/lib/listing/filters";

export const metadata = {
  title: "Tours, treks & pilgrimages",
  description: "Browse every Parikrama tour by region, budget, duration and who's travelling — with the full price upfront.",
  // Filtered views all point search engines at the one listing page.
  alternates: { canonical: "/tours" },
};

const num = (v?: string) => (v && !Number.isNaN(Number(v)) ? Number(v) : undefined);

export default async function ToursPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = cleanParams(await searchParams);

  const results = await listToursForListing({
    destination: sp.destination,
    category: sp.category,
    region: sp.region,
    country: sp.country,
    tag: sp.tag,
    minBudget: num(sp.minBudget),
    maxBudget: num(sp.maxBudget),
    durationMin: num(sp.durationMin),
    durationMax: num(sp.durationMax),
    mealPlan: sp.mealPlan,
    difficulty: sp.difficulty,
    month: num(sp.month),
    season: sp.season as Season | undefined,
    sort: sp.sort,
    city: sp.city,
  });

  const trekFacets = sp.category === "TREK" ? await getTrekCategoryFacets() : null;
  const chips = activeFilterChips(sp);
  // Card links carry the chosen city so the tour page prices for it too.
  const cardQuery = sp.city ? `?city=${encodeURIComponent(sp.city)}` : "";

  return (
    <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[260px_1fr] lg:gap-10">
      <FilterRail sp={sp} activeCount={chips.length} />

      <section aria-labelledby="results-heading">
        {trekFacets && <TreksByCategories facets={trekFacets} />}

        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h1 id="results-heading" className="font-display text-2xl font-extrabold tracking-tight md:text-3xl" aria-live="polite">
            {results.length} {results.length === 1 ? "tour" : "tours"} found
          </h1>
          <SortSelect />
        </div>

        {chips.length > 0 && (
          <div className="mb-6 flex flex-wrap items-center gap-2" aria-label="Active filters">
            {chips.map((chip) => (
              <Link
                key={chip.label}
                href={chip.removeHref}
                scroll={false}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-accent-soft py-1 pl-3 pr-2 text-sm font-medium text-accent-strong transition-colors hover:bg-accent hover:text-white"
                aria-label={`Remove filter: ${chip.label}`}
              >
                {chip.label}
                <X size={14} aria-hidden="true" />
              </Link>
            ))}
            <Link href="/tours" scroll={false} className="inline-flex min-h-9 items-center px-2 text-sm font-semibold text-accent underline-offset-2 hover:underline">
              Clear all
            </Link>
          </div>
        )}

        {results.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-surface px-6 py-14 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-accent-soft text-accent">
              <SearchX size={26} aria-hidden="true" />
            </span>
            <p className="font-display mt-4 text-2xl font-extrabold">No tours match all of that</p>
            <p className="mt-2 max-w-md text-foreground-muted">
              Try removing a filter above, widening your budget, or picking a different duration.
            </p>
            <Link href="/tours" className="mt-6 inline-flex min-h-11 items-center rounded-full bg-accent px-6 text-sm font-semibold text-white press-feedback hover:bg-accent-strong">
              Clear filters
            </Link>
          </div>
        ) : (
          <ResultsGrid
            cardQuery={cardQuery}
            results={results.map(({ tour, futureDepartures, cheapestPricePerPerson }) => ({
              tourId: tour.id,
              slug: tour.slug,
              title: tour.title,
              heroImage: tour.heroImage,
              durationDays: tour.durationDays,
              durationNights: tour.durationNights,
              cheapestPricePerPerson,
              nextDates: futureDepartures.slice(0, 3).map((d) => d.startDate.toISOString()),
            }))}
          />
        )}
      </section>
    </div>
  );
}

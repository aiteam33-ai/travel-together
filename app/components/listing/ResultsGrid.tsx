"use client";

import TourCard from "../TourCard";

interface ResultItem {
  tourId: string;
  slug: string;
  title: string;
  heroImage: string;
  durationDays: number;
  durationNights: number;
  cheapestPricePerPerson: number | null;
  nextDates: string[];
}

export default function ResultsGrid({ results, cardQuery = "" }: { results: ResultItem[]; cardQuery?: string }) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {results.map((r, i) => (
        <div
          key={r.tourId}
          // The first row is the page's main content: shown immediately so its
          // image paints without waiting; later cards fade up in a light stagger.
          className={i < 3 ? undefined : "anim-fade-up"}
          style={i < 3 ? undefined : { animationDelay: `${Math.min(i, 8) * 40}ms` }}
        >
          <TourCard
            tourId={r.tourId}
            slug={r.slug}
            title={r.title}
            heroImage={r.heroImage}
            durationDays={r.durationDays}
            durationNights={r.durationNights}
            cheapestPricePerPerson={r.cheapestPricePerPerson}
            nextDates={r.nextDates.map((d) => new Date(d))}
            linkQuery={cardQuery}
            headingLevel={2}
            imagePriority={i === 0}
          />
        </div>
      ))}
    </div>
  );
}

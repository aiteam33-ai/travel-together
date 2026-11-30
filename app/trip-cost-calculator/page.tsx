import { prisma } from "@/lib/db/client";
import TripCostCalculator from "@/app/components/pricing/TripCostCalculator";
import TourPicker from "@/app/components/TourPicker";
import AddToGroupButton from "@/app/components/socials/AddToGroupButton";

export const metadata = {
  title: "Trip cost calculator",
  description: "Work out the whole trip cost — travellers, departure city, taxes and add-ons — before you call anyone.",
  alternates: { canonical: "/trip-cost-calculator" },
};

export default async function TripCostCalculatorPage({
  searchParams,
}: {
  searchParams: Promise<{ tourSlug?: string }>;
}) {
  const sp = await searchParams;
  // One light query for the picker, then one query for the chosen tour.
  const allTours = await prisma.tour.findMany({ select: { slug: true, title: true }, orderBy: { title: "asc" } });
  const selectedSlug = allTours.some((t) => t.slug === sp.tourSlug) ? sp.tourSlug! : allTours[0]?.slug;
  const selectedTour = selectedSlug
    ? await prisma.tour.findUnique({ where: { slug: selectedSlug }, include: { departures: { orderBy: { startDate: "asc" } } } })
    : null;

  if (!selectedTour) {
    return <p>No tours available yet.</p>;
  }

  const futureDepartures = selectedTour.departures
    .filter((d) => d.startDate >= new Date())
    .map((d) => ({ id: d.id, startDate: d.startDate.toISOString(), seatsLeft: d.totalSeats - d.seatsBooked }));

  return (
    <div>
      <p className="font-heading text-xs font-bold uppercase tracking-[0.2em] text-accent">Trip cost calculator</p>
      <h1 className="font-display mt-2 text-3xl font-extrabold tracking-tight md:text-4xl">
        The whole trip cost, <em className="not-italic text-sunset">before</em> you call anyone
      </h1>
      <p className="mt-3 max-w-2xl text-foreground-muted">
        Pick a tour, set who&apos;s going and where you&apos;re leaving from. Every figure updates as you go — taxes,
        booking amount and when the balance is due.
      </p>

      <TourPicker tours={allTours} selectedSlug={selectedSlug!} />

      <div className="mt-6">
        {futureDepartures.length > 0 ? (
          // Keyed by tour so switching tours starts from fresh defaults.
          <TripCostCalculator
            key={selectedTour.id}
            tourId={selectedTour.id}
            tourSlug={selectedTour.slug}
            tourTitle={selectedTour.title}
            isInternational={selectedTour.isInternational}
            departures={futureDepartures}
          />
        ) : (
          <p className="text-sm text-foreground-muted">No upcoming departures for this tour.</p>
        )}
      </div>

      <div className="mt-6 max-w-xs">
        <AddToGroupButton tourId={selectedTour.id} label="Share with a group" />
      </div>
    </div>
  );
}

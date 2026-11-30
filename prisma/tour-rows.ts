import type { Prisma, PrismaClient } from "@prisma/client";

type Db = PrismaClient | Prisma.TransactionClient;

interface TourSource {
  id: string;
  title: string;
  heroImage: string;
  gallery: string;
  itinerary: string;
  cancellationPolicy: string;
}

/**
 * Writes TourDay / TourImage / CancellationSlab rows from a tour's JSON
 * fields — the same rules as the 20261130 migration backfill. Safe to re-run
 * (existing rows are skipped).
 */
export async function writeTourDetailRows(db: Db, tour: TourSource): Promise<void> {
  const days = JSON.parse(tour.itinerary) as { day: number; title: string; description?: string }[];
  const slabs = JSON.parse(tour.cancellationPolicy) as { daysBefore: number; feePercent: number }[];
  const gallery = tour.gallery.split(",").map((g) => g.trim()).filter(Boolean);

  await db.tourDay.createMany({
    data: days.map((d) => ({ tourId: tour.id, dayNumber: d.day, title: d.title ?? "", description: d.description ?? "" })),
    skipDuplicates: true,
  });
  await db.tourImage.createMany({
    data: [
      ...(tour.heroImage ? [{ tourId: tour.id, url: tour.heroImage, alt: `${tour.title} — main photo`, position: 0 }] : []),
      ...gallery.map((url, i) => ({ tourId: tour.id, url, alt: `${tour.title} — photo ${i + 1}`, position: i + 1 })),
    ],
    skipDuplicates: true,
  });
  await db.cancellationSlab.createMany({
    data: slabs.map((c) => ({ tourId: tour.id, daysBefore: c.daysBefore, feePercent: Math.round(c.feePercent) })),
    skipDuplicates: true,
  });
}

/** Creates Traveller rows for bookings that don't have any yet, from travellersJson. */
export async function backfillTravellers(db: Db): Promise<void> {
  const bookings = await db.booking.findMany({ where: { travellers: { none: {} } }, select: { id: true, travellersJson: true } });
  for (const b of bookings) {
    const details = (JSON.parse(b.travellersJson) as { details?: { name?: string; age?: number; mealChoice?: string; gender?: string }[] }).details ?? [];
    if (details.length === 0) continue;
    await db.traveller.createMany({
      data: details.map((t) => ({
        bookingId: b.id,
        name: t.name || "Traveller",
        age: Number.isInteger(t.age) ? t.age : null,
        gender: t.gender ?? null,
        mealPreference: t.mealChoice ?? null,
      })),
    });
  }
}

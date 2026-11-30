// Adds the EXTRA_TOURS catalogue batch to an existing database WITHOUT
// touching anything else — unlike prisma/seed.ts, which wipes every table
// (bookings, users, groups) first and must never be run against production.
//
//   npx tsx prisma/add-tours.ts            # dry run: lists what would be added
//   npx tsx prisma/add-tours.ts --apply    # actually inserts
//
// Safe to re-run: a tour whose slug already exists is skipped. No sample
// reviews are created for these tours.
import { PrismaClient } from "@prisma/client";
import { writeTourDetailRows } from "./tour-rows";
import { DEPARTURE_CITIES, DepartureCityCode } from "../lib/pricing/constants";
import { tourPhotoUrl } from "../lib/tour-photos";
import { EXTRA_TOURS, EXTRA_TOUR_PHOTOS } from "./tours-extra";

const prisma = new PrismaClient();
const apply = process.argv.includes("--apply");

const COMMON_CANCELLATION = JSON.stringify([
  { daysBefore: 45, feePercent: 10 },
  { daysBefore: 30, feePercent: 25 },
  { daysBefore: 15, feePercent: 50 },
  { daysBefore: 7, feePercent: 75 },
  { daysBefore: 0, feePercent: 100 },
]);

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

const photo = (id: string) => `https://images.unsplash.com/${id}`;

async function main() {
  // Catch data mistakes before writing anything.
  for (const t of EXTRA_TOURS) {
    if (t.itineraryTitles.length !== t.durationDays) throw new Error(`${t.title}: itinerary has ${t.itineraryTitles.length} days, durationDays is ${t.durationDays}`);
    if (!EXTRA_TOUR_PHOTOS[t.title]) throw new Error(`${t.title}: no photos`);
    if (!t.isInternational && !t.region) throw new Error(`${t.title}: domestic tour without a region`);
  }

  const cities = DEPARTURE_CITIES.filter((c) => c !== "JOIN_AT_DESTINATION") as DepartureCityCode[];
  const existing = new Set((await prisma.tour.findMany({ select: { slug: true } })).map((t) => t.slug));
  const toAdd = EXTRA_TOURS.filter((t) => !existing.has(slugify(t.title)));

  console.log(`${existing.size} tours in the database; ${toAdd.length} of ${EXTRA_TOURS.length} new tours to add.`);
  for (const t of EXTRA_TOURS) console.log(`  ${existing.has(slugify(t.title)) ? "skip (exists)" : apply ? "add" : "would add"}  ${t.title}`);
  if (!apply) {
    console.log("\nDry run only — re-run with --apply to insert.");
    return;
  }

  for (const [idx, t] of toAdd.entries()) {
    const slug = slugify(t.title);
    const photos = EXTRA_TOUR_PHOTOS[t.title];
    const itinerary = t.itineraryTitles.map((title, i) => ({
      day: i + 1,
      title,
      description: `${title}. Includes stops as per the day's plan; your tour manager will share exact timings the evening before.`,
    }));

    await prisma.$transaction(async (tx) => {
      const tour = await tx.tour.create({
        data: {
          slug,
          title: t.title,
          category: t.category,
          region: t.isInternational ? null : t.region ?? null,
          country: t.country ?? null,
          tags: t.tags.join(","),
          summary: t.summary,
          description: t.description,
          durationDays: t.durationDays,
          durationNights: t.durationNights,
          mealPlan: t.mealPlan.join(","),
          isInternational: !!t.isInternational,
          difficulty: t.difficulty,
          altitudeMeters: t.altitudeMeters,
          fitnessNote: t.fitnessNote,
          gearList: t.gearList ? JSON.stringify(t.gearList) : null,
          heroImage: tourPhotoUrl(photo(photos[0])),
          gallery: photos.slice(1).map((p) => tourPhotoUrl(photo(p))).join(","),
          itinerary: JSON.stringify(itinerary),
          inclusions: JSON.stringify(t.inclusions),
          exclusions: JSON.stringify(t.exclusions),
          hotels: JSON.stringify(t.hotels),
          cancellationPolicy: COMMON_CANCELLATION,
          faqs: JSON.stringify(t.faqs),
          documentsNeeded: JSON.stringify(t.documentsNeeded),
        },
      });
      await writeTourDetailRows(tx, tour);

      // Same departure/pricing rules as prisma/seed.ts.
      const depCount = Math.max(3, Math.min(6, t.departureCount));
      for (let d = 0; d < depCount; d++) {
        const startDate = new Date();
        startDate.setHours(0, 0, 0, 0);
        startDate.setDate(startDate.getDate() + 20 + d * 25 + idx);
        const endDate = new Date(startDate);
        endDate.setDate(endDate.getDate() + t.durationDays - 1);

        const seasonMultiplier = 1 + (d % 3) * 0.05;
        const basePricePaise = Math.round(t.basePricePerPerson * seasonMultiplier * 100);
        const departure = await tx.departure.create({
          data: {
            tourId: tour.id,
            startDate,
            endDate,
            totalSeats: 25,
            seatsBooked: 0, // new departures start empty
            basePricePerPerson: basePricePaise,
          },
        });

        const cityUpliftPaise = Math.round((t.cityUplift ?? 5000) * seasonMultiplier * 100);
        await tx.departureCityPrice.createMany({
          data: cities.map((city) => ({
            departureId: departure.id,
            city,
            pricePerPerson: basePricePaise + cityUpliftPaise,
            singleSupplement: Math.round(basePricePaise * 0.35),
            childWithBedPrice: Math.round((basePricePaise + cityUpliftPaise) * 0.8),
            childNoBedPrice: Math.round((basePricePaise + cityUpliftPaise) * 0.6),
            infantPrice: Math.round((basePricePaise + cityUpliftPaise) * 0.1),
          })),
        });
      }
    }, { timeout: 30000 });
    console.log(`  added ${t.title}`);
  }

  console.log(`\nDone. ${await prisma.tour.count()} tours in the database.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());

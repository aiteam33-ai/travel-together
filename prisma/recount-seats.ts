// Recomputes Departure.seatsBooked from the bookings that actually exist.
//
//   npx tsx prisma/recount-seats.ts           # dry run: shows what would change
//   npx tsx prisma/recount-seats.ts --apply   # writes the corrected counts
//
// Cancelled bookings don't hold seats. Safe to re-run.
import { PrismaClient } from "@prisma/client";
import { applySeatRecount, planSeatRecount } from "./seat-count";

const prisma = new PrismaClient();
const apply = process.argv.includes("--apply");

async function main() {
  const plan = await planSeatRecount(prisma);
  console.log(`${plan.departures} departures, ${plan.activeBookings} active bookings.`);
  console.log(`Seats booked: ${plan.before} now → ${plan.after} from real bookings. ${plan.changes.length} departures change.`);
  if (!apply) {
    console.log("Dry run only — re-run with --apply to write.");
    return;
  }
  await applySeatRecount(prisma, plan);
  const check = await prisma.departure.aggregate({ _sum: { seatsBooked: true } });
  console.log(`Done. Seats booked across all departures: ${check._sum.seatsBooked}.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());

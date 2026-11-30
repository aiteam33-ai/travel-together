import type { PrismaClient } from "@prisma/client";

// Seats one booking occupies — must match checkout (app/api/bookings/route.ts):
// adults + children with bed + children without bed. Infants take no seat.
export function seatsForBooking(travellersJson: string): number {
  const parsed = JSON.parse(travellersJson) as { counts?: Record<string, number> };
  const c = parsed.counts ?? {};
  return (c.adults ?? 0) + (c.childrenWithBed ?? 0) + (c.childrenWithoutBed ?? 0);
}

export interface SeatRecount {
  departures: number;
  activeBookings: number;
  before: number;
  after: number;
  changes: { id: string; from: number; to: number }[];
}

/** Works out each departure's real seatsBooked from non-cancelled bookings. */
export async function planSeatRecount(prisma: PrismaClient): Promise<SeatRecount> {
  const [departures, bookings] = await Promise.all([
    prisma.departure.findMany({ select: { id: true, seatsBooked: true, totalSeats: true } }),
    prisma.booking.findMany({ where: { status: { not: "CANCELLED" } }, select: { departureId: true, travellersJson: true } }),
  ]);
  const real = new Map<string, number>();
  for (const b of bookings) real.set(b.departureId, (real.get(b.departureId) ?? 0) + seatsForBooking(b.travellersJson));

  const target = (d: { id: string; totalSeats: number }) => Math.min(real.get(d.id) ?? 0, d.totalSeats);
  return {
    departures: departures.length,
    activeBookings: bookings.length,
    before: departures.reduce((s, d) => s + d.seatsBooked, 0),
    after: departures.reduce((s, d) => s + target(d), 0),
    changes: departures.map((d) => ({ id: d.id, from: d.seatsBooked, to: target(d) })).filter((c) => c.from !== c.to),
  };
}

export async function applySeatRecount(prisma: PrismaClient, plan: SeatRecount): Promise<void> {
  await prisma.$transaction(plan.changes.map((c) => prisma.departure.update({ where: { id: c.id }, data: { seatsBooked: c.to } })));
}

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { paymentAmountFor } from "@/lib/payments/amount";
import { createOrder, razorpayConfigured, razorpayKeyId } from "@/lib/payments/razorpay";

// The browser picks WHICH payment (booking amount or full); the amount is
// worked out here from the booking itself and fixed into the Razorpay order.
const schema = z.object({ choice: z.enum(["BOOKING", "FULL"]) });

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!razorpayConfigured()) return NextResponse.json({ error: "Online payments aren't switched on yet." }, { status: 503 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const { id } = await params;
  const booking = await prisma.booking.findFirst({ where: { id, userId: user.id }, include: { tour: { select: { title: true } } } });
  if (!booking) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (booking.status === "HELD" && booking.holdExpiresAt && booking.holdExpiresAt < new Date()) {
    return NextResponse.json({ error: "Your seat hold has expired. Hold your seats again to continue." }, { status: 410 });
  }

  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid payment request." }, { status: 400 });
  const due = paymentAmountFor(booking, parsed.data.choice);
  if (!due.ok) return NextResponse.json({ error: due.error }, { status: 400 });

  let order;
  try {
    order = await createOrder(due.amount, booking.bookingRef, { bookingId: booking.id, bookingRef: booking.bookingRef, choice: due.choice });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Couldn't start the payment. Please try again in a minute." }, { status: 502 });
  }
  await prisma.payment.create({
    data: { bookingId: booking.id, amount: due.amount, method: "RAZORPAY", status: "CREATED", gatewayOrderId: order.id },
  });

  return NextResponse.json({
    keyId: razorpayKeyId(),
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    description: `${booking.tour.title} · ${booking.bookingRef}`,
    prefill: { name: user.name ?? undefined, email: user.email ?? undefined, contact: user.phone ?? undefined },
  });
}

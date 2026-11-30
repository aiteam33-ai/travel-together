import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { simulatePayment } from "@/lib/mocks/payment-gateway";
import { paymentAmountFor } from "@/lib/payments/amount";
import { razorpayConfigured } from "@/lib/payments/razorpay";
import { recordSuccessfulPayment } from "@/lib/payments/record";

// DEMO gateway, used only while Razorpay keys aren't set. Once
// RAZORPAY_KEY_ID/RAZORPAY_KEY_SECRET exist, this route refuses every call
// and checkout goes through /api/bookings/[id]/razorpay/*.
const schema = z.object({
  method: z.enum(["UPI", "CARD", "NETBANKING"]),
  choice: z.enum(["BOOKING", "FULL"]),
  simulate: z.enum(["SUCCESS", "FAILED", "PENDING", "RANDOM"]).default("RANDOM"),
});

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (razorpayConfigured()) return NextResponse.json({ error: "Demo payments are switched off." }, { status: 403 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const { id } = await params;
  const booking = await prisma.booking.findFirst({ where: { id, userId: user.id } });
  if (!booking) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (booking.holdExpiresAt && booking.holdExpiresAt < new Date() && booking.status === "HELD") {
    return NextResponse.json({ error: "Your seat hold has expired. Please start the booking again." }, { status: 410 });
  }

  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid payment request." }, { status: 400 });

  // The amount comes from the booking, never from the browser.
  const due = paymentAmountFor(booking, parsed.data.choice);
  if (!due.ok) return NextResponse.json({ error: due.error }, { status: 400 });

  const result = simulatePayment(parsed.data.method, parsed.data.simulate);
  const row = await prisma.payment.create({
    data: { bookingId: booking.id, amount: due.amount, method: parsed.data.method, status: result === "SUCCESS" ? "CREATED" : result },
  });
  if (result === "SUCCESS") await recordSuccessfulPayment(row.id, null, parsed.data.method);

  return NextResponse.json({ ok: true, result });
}

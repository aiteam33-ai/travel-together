import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { capturePayment, fetchPayment, razorpayConfigured, verifyCheckoutSignature } from "@/lib/payments/razorpay";
import { recordSuccessfulPayment } from "@/lib/payments/record";

const schema = z.object({
  razorpay_order_id: z.string().min(1).max(64),
  razorpay_payment_id: z.string().min(1).max(64),
  razorpay_signature: z.string().min(1).max(256),
});

// Called by the checkout page after Razorpay Checkout reports success. The
// payment is only recorded if (1) the signature proves Razorpay sent it,
// (2) the order belongs to this booking, and (3) Razorpay's own API confirms
// the payment was captured for exactly the order amount.
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!razorpayConfigured()) return NextResponse.json({ error: "Online payments aren't switched on yet." }, { status: 503 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const { id } = await params;

  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid payment confirmation." }, { status: 400 });
  const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = parsed.data;

  if (!verifyCheckoutSignature(orderId, paymentId, signature)) {
    return NextResponse.json({ error: "We couldn't verify this payment." }, { status: 400 });
  }

  const row = await prisma.payment.findFirst({
    where: { gatewayOrderId: orderId, bookingId: id, booking: { userId: user.id } },
  });
  if (!row) return NextResponse.json({ error: "Payment not found for this booking." }, { status: 404 });
  if (row.status === "SUCCESS") {
    const booking = await prisma.booking.findUniqueOrThrow({ where: { id } });
    return NextResponse.json({ ok: true, status: booking.status });
  }

  let payment = await fetchPayment(paymentId);
  if (payment.order_id !== orderId || payment.amount !== row.amount || payment.currency !== "INR") {
    console.error("Razorpay payment mismatch", { orderId, paymentId });
    return NextResponse.json({ error: "We couldn't verify this payment." }, { status: 400 });
  }
  if (payment.status === "authorized") payment = await capturePayment(paymentId, row.amount);
  if (payment.status !== "captured") {
    await prisma.payment.updateMany({ where: { id: row.id, status: "CREATED" }, data: { status: payment.status === "failed" ? "FAILED" : "PENDING" } });
    return NextResponse.json({ error: "Your payment hasn't completed yet. If money left your account, it will show here shortly." }, { status: 409 });
  }

  const result = await recordSuccessfulPayment(row.id, paymentId, payment.method?.toUpperCase() ?? "RAZORPAY");
  return NextResponse.json({ ok: true, status: result.bookingStatus });
}

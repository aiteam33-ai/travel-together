// Applies a successful payment to its booking exactly once. Used by the
// Checkout return (verify route) and, from chunk 1.4, the Razorpay webhook —
// whichever arrives first applies it; the other finds it already done.
import { prisma } from "../db/client";
import { sendMessage } from "../mocks/outbox";
import { logEvent } from "../groups/access";
import { formatRupees } from "../pricing/format";

export interface RecordResult {
  applied: boolean; // false = this payment had already been recorded
  bookingStatus: string;
}

export async function recordSuccessfulPayment(paymentRowId: string, gatewayPaymentId: string | null, method: string): Promise<RecordResult> {
  const result = await prisma.$transaction(async (tx) => {
    // Only flips a payment that isn't SUCCESS yet, so a repeat call changes nothing.
    const flipped = await tx.payment.updateMany({
      where: { id: paymentRowId, status: { not: "SUCCESS" } },
      data: { status: "SUCCESS", gatewayPaymentId, method },
    });
    const payment = await tx.payment.findUniqueOrThrow({ where: { id: paymentRowId } });
    if (flipped.count === 0) {
      const booking = await tx.booking.findUniqueOrThrow({ where: { id: payment.bookingId } });
      return { applied: false, bookingStatus: booking.status, booking, amount: payment.amount };
    }
    const bumped = await tx.booking.update({
      where: { id: payment.bookingId },
      data: { amountPaid: { increment: payment.amount }, holdExpiresAt: null },
    });
    const status = bumped.amountPaid >= bumped.amountDue ? "PAID" : "PARTIALLY_PAID";
    const booking = await tx.booking.update({ where: { id: bumped.id }, data: { status } });
    return { applied: true, bookingStatus: status, booking, amount: payment.amount };
  });

  if (result.applied) {
    const user = await prisma.user.findUnique({ where: { id: result.booking.userId } });
    const contact = user?.email ?? user?.phone;
    if (contact) {
      await sendMessage(
        "EMAIL",
        contact,
        `Your booking ${result.booking.bookingRef} is confirmed. Amount paid: ${formatRupees(result.amount)}.`,
        "Booking confirmed — Parikrama Holidays",
      );
    }
    if (user?.phone) await sendMessage("WHATSAPP", user.phone, `Your booking ${result.booking.bookingRef} is confirmed!`);
    await logEvent("BOOKING_CONFIRMED", result.booking.userId, { bookingId: result.booking.id, groupId: result.booking.groupId });
  }
  return { applied: result.applied, bookingStatus: result.bookingStatus };
}

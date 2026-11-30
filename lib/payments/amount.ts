// Works out how much a customer may pay right now. The browser only says
// WHICH payment it wants ("BOOKING" = the 25% booking amount, "FULL" = all
// that's left); the amount itself always comes from here, from the booking's
// own stored figures.
import { bookingAmount } from "../pricing/constants";

export type PaymentChoice = "BOOKING" | "FULL";

export interface PayableBooking {
  amountDue: number; // paise
  amountPaid: number; // paise
  status: string;
  /** The pricing snapshot stored on the booking when it was created. */
  pricingSnapshotJson: string;
}

export type PaymentAmountResult = { ok: true; amount: number; choice: PaymentChoice } | { ok: false; error: string };

interface SnapshotSchedule {
  fullPaymentRequired?: boolean;
  bookingAmount?: number;
}

function scheduleOf(snapshotJson: string): SnapshotSchedule | undefined {
  try {
    return (JSON.parse(snapshotJson) as { output?: { paymentSchedule?: SnapshotSchedule } }).output?.paymentSchedule;
  } catch {
    return undefined;
  }
}

export function paymentAmountFor(booking: PayableBooking, choice: PaymentChoice): PaymentAmountResult {
  if (booking.status === "CANCELLED" || booking.status === "COMPLETED") {
    return { ok: false, error: "This booking can't take payments." };
  }
  const remaining = booking.amountDue - booking.amountPaid;
  if (remaining <= 0) return { ok: false, error: "This booking is already fully paid." };

  const schedule = scheduleOf(booking.pricingSnapshotJson);
  const bookingTarget = schedule?.bookingAmount ?? bookingAmount(booking.amountDue);
  const bookingStillDue = bookingTarget - booking.amountPaid;

  // Close to departure, or the booking amount is already in: only the rest can be paid.
  if (schedule?.fullPaymentRequired || bookingStillDue <= 0 || choice === "FULL") {
    return { ok: true, amount: remaining, choice: "FULL" };
  }
  return { ok: true, amount: Math.min(bookingStillDue, remaining), choice: "BOOKING" };
}

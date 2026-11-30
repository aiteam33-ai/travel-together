import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { paymentAmountFor, type PayableBooking } from "./amount";
import { verifyCheckoutSignature } from "./razorpay";

const snap = (schedule: object) => JSON.stringify({ output: { paymentSchedule: schedule } });
const booking = (o: Partial<PayableBooking> = {}): PayableBooking => ({
  amountDue: 10_000_000, // ₹1,00,000
  amountPaid: 0,
  status: "HELD",
  pricingSnapshotJson: snap({ bookingAmount: 2_500_000, fullPaymentRequired: false }),
  ...o,
});

describe("paymentAmountFor", () => {
  it("charges the 25% booking amount first", () => {
    expect(paymentAmountFor(booking(), "BOOKING")).toEqual({ ok: true, amount: 2_500_000, choice: "BOOKING" });
  });
  it("lets the customer pay in full", () => {
    expect(paymentAmountFor(booking(), "FULL")).toEqual({ ok: true, amount: 10_000_000, choice: "FULL" });
  });
  it("requires the full amount close to departure", () => {
    const b = booking({ pricingSnapshotJson: snap({ bookingAmount: 2_500_000, fullPaymentRequired: true }) });
    expect(paymentAmountFor(b, "BOOKING")).toEqual({ ok: true, amount: 10_000_000, choice: "FULL" });
  });
  it("asks only for the balance once the booking amount is in", () => {
    expect(paymentAmountFor(booking({ amountPaid: 2_500_000, status: "PARTIALLY_PAID" }), "BOOKING")).toEqual({ ok: true, amount: 7_500_000, choice: "FULL" });
  });
  it("refuses paid, cancelled and completed bookings", () => {
    expect(paymentAmountFor(booking({ amountPaid: 10_000_000, status: "PAID" }), "FULL").ok).toBe(false);
    expect(paymentAmountFor(booking({ status: "CANCELLED" }), "FULL").ok).toBe(false);
    expect(paymentAmountFor(booking({ status: "COMPLETED" }), "FULL").ok).toBe(false);
  });
  it("falls back to 25% when an old booking has no schedule", () => {
    expect(paymentAmountFor(booking({ pricingSnapshotJson: "{}" }), "BOOKING")).toEqual({ ok: true, amount: 2_500_000, choice: "BOOKING" });
  });
});

describe("verifyCheckoutSignature", () => {
  const secret = "test_secret";
  const good = createHmac("sha256", secret).update("order_1|pay_1").digest("hex");
  it("accepts Razorpay's signature", () => {
    expect(verifyCheckoutSignature("order_1", "pay_1", good, secret)).toBe(true);
  });
  it("rejects a signature for another payment or a forged one", () => {
    expect(verifyCheckoutSignature("order_1", "pay_2", good, secret)).toBe(false);
    expect(verifyCheckoutSignature("order_1", "pay_1", "0".repeat(64), secret)).toBe(false);
    expect(verifyCheckoutSignature("order_1", "pay_1", "short", secret)).toBe(false);
  });
});

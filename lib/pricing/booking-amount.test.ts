import { describe, expect, it } from "vitest";
import { BOOKING_AMOUNT_PERCENT, bookingAmount } from "./constants";

describe("bookingAmount", () => {
  it("is 25% of the total", () => {
    expect(BOOKING_AMOUNT_PERCENT).toBe(25);
    expect(bookingAmount(2_950_000)).toBe(737_500); // ₹29,500 → ₹7,375
  });

  it("rounds to the nearest paisa", () => {
    expect(bookingAmount(101)).toBe(25); // 25.25 → 25
    expect(bookingAmount(103)).toBe(26); // 25.75 → 26
  });

  it("is zero for a zero total", () => {
    expect(bookingAmount(0)).toBe(0);
  });
});

import { describe, expect, it } from "vitest";
import { computePricing } from "./engine";
import { decideCoupon, pickEffective, type CouponRow } from "./config";
import type { PricingEngineInput } from "./types";

// ₹25,000 per adult from the city (₹20,000 tour + ₹5,000 travel), 5 days.
function input(overrides: Partial<PricingEngineInput> = {}): PricingEngineInput {
  return {
    tourId: "t1",
    departureId: "d1",
    isInternational: false,
    departureCityPricePerPerson: 2_500_000,
    tourPricePerPerson: 2_000_000,
    departureCityLabel: "Pune",
    singleSupplementPerRoom: 700_000,
    childWithBedPrice: 2_000_000,
    childNoBedPrice: 1_500_000,
    infantPrice: 250_000,
    travellers: { adults: 2, childrenWithBed: 0, childrenWithoutBed: 0, infants: 0, rooms: 1, singleOccupancyRooms: 0 },
    joiningTravel: { joiningAtDestination: false },
    addOns: { travelInsurance: false, visaFees: false, excursionIds: [], excursionsTotal: 0, roomUpgrade: false, roomUpgradePricePerRoom: 0, homeCityAirportTransfer: false },
    personalSpending: { preset: "COMFORT", perDayPerPerson: 200_000, days: 5 },
    gstRatePercent: 5,
    tcsRatePercent: 0,
    emiMonthsOptions: [],
    amountDuePercentNow: 25,
    ...overrides,
  };
}
const line = (out: ReturnType<typeof computePricing>, prefix: string) => out.paidToUs.find((l) => l.label.startsWith(prefix));

describe("traveller types", () => {
  it("prices each traveller type separately", () => {
    const out = computePricing(input({ travellers: { adults: 2, childrenWithBed: 1, childrenWithoutBed: 1, infants: 1, rooms: 1, singleOccupancyRooms: 0 } }));
    expect(line(out, "Tour price")?.amount).toBe(4_000_000);
    expect(line(out, "Travel from Pune")?.amount).toBe(1_000_000);
    expect(line(out, "Children with bed")?.amount).toBe(2_000_000);
    expect(line(out, "Children without bed")?.amount).toBe(1_500_000);
    expect(line(out, "Infants")?.amount).toBe(250_000);
    expect(out.paidToUsSubtotal).toBe(8_750_000);
    expect(out.totalTravellers).toBe(5);
  });

  it("falls back to 70% of the adult price for a child without bed when no price is set", () => {
    const out = computePricing(input({ childNoBedPrice: undefined, travellers: { adults: 1, childrenWithBed: 0, childrenWithoutBed: 1, infants: 0, rooms: 1, singleOccupancyRooms: 0 } }));
    expect(line(out, "Children without bed")?.amount).toBe(1_750_000); // 70% of ₹25,000
  });

  it("adds a single-occupancy supplement per single room", () => {
    const out = computePricing(input({ travellers: { adults: 3, childrenWithBed: 0, childrenWithoutBed: 0, infants: 0, rooms: 2, singleOccupancyRooms: 1 } }));
    expect(line(out, "Single occupancy supplement")?.amount).toBe(700_000);
  });

  it("infants don't count towards personal spending", () => {
    const out = computePricing(input({ travellers: { adults: 2, childrenWithBed: 0, childrenWithoutBed: 0, infants: 1, rooms: 1, singleOccupancyRooms: 0 } }));
    expect(out.ownSpendingSubtotal).toBe(200_000 * 5 * 2);
  });
});

describe("taxes", () => {
  it("charges GST on the subtotal after discounts", () => {
    const out = computePricing(input({ couponDiscountPercent: 10 }));
    // ₹50,000 − 10% = ₹45,000; GST 5% = ₹2,250
    expect(out.paidToUsSubtotal).toBe(4_500_000);
    expect(out.taxes.find((t) => t.label.startsWith("GST"))?.amount).toBe(225_000);
  });

  it("charges TCS only on international trips", () => {
    expect(computePricing(input({ tcsRatePercent: 5 })).taxes.some((t) => t.label.startsWith("TCS"))).toBe(false);
    const intl = computePricing(input({ isInternational: true, tcsRatePercent: 5 }));
    expect(intl.taxes.find((t) => t.label.startsWith("TCS"))?.amount).toBe(250_000);
    expect(intl.grandTotal).toBe(5_000_000 + 250_000 + 250_000);
  });
});

describe("coupons in the engine", () => {
  it("applies a flat discount", () => {
    const out = computePricing(input({ couponDiscountFlat: 200_000 }));
    expect(out.paidToUsSubtotal).toBe(4_800_000);
  });
  it("passes the coupon result through to the output", () => {
    const out = computePricing(input({ coupon: { code: "EARLY", applied: false, reason: "expired" } }));
    expect(out.coupon).toEqual({ code: "EARLY", applied: false, reason: "expired" });
  });
});

describe("insurance", () => {
  it("prices insurance per traveller per day, infants included", () => {
    const out = computePricing(input({
      addOns: { ...input().addOns, travelInsurance: true },
      insurancePerPersonPerDay: 5_000,
      travellers: { adults: 2, childrenWithBed: 0, childrenWithoutBed: 0, infants: 1, rooms: 1, singleOccupancyRooms: 0 },
    }));
    expect(line(out, "Travel insurance")?.amount).toBe(5_000 * 5 * 3);
    expect(line(out, "Travel insurance")?.isEstimate).toBe(true);
  });
  it("adds nothing when insurance isn't chosen", () => {
    expect(line(computePricing(input({ insurancePerPersonPerDay: 5_000 })), "Travel insurance")).toBeUndefined();
  });
});

describe("rounding", () => {
  it("keeps every amount a whole number of paise and the schedule adds up", () => {
    const out = computePricing(input({
      departureCityPricePerPerson: 3_333_333,
      tourPricePerPerson: 3_000_001,
      couponDiscountPercent: 7,
      gstRatePercent: 5,
      departureStartDate: "2027-06-01T00:00:00.000Z",
      asOf: "2026-12-01T00:00:00.000Z",
      travellers: { adults: 3, childrenWithBed: 0, childrenWithoutBed: 0, infants: 0, rooms: 2, singleOccupancyRooms: 0 },
    }));
    for (const l of [...out.paidToUs, ...out.taxes]) expect(Number.isInteger(l.amount)).toBe(true);
    expect(out.paymentSchedule!.bookingAmount + out.paymentSchedule!.balance).toBe(out.grandTotal);
    expect(out.amountDueNow + out.amountDueLater).toBe(out.grandTotal);
  });
});

describe("pickEffective (dated settings)", () => {
  const rows = [
    { value: 5, effectiveFrom: new Date("2025-01-01") },
    { value: 12, effectiveFrom: new Date("2026-04-01") },
    { value: 18, effectiveFrom: new Date("2027-04-01") }, // scheduled, not yet in force
  ];
  it("uses the latest rate already in effect", () => {
    expect(pickEffective(rows, new Date("2026-12-01"))?.value).toBe(12);
  });
  it("ignores rates scheduled for the future", () => {
    expect(pickEffective(rows, new Date("2027-03-31"))?.value).toBe(12);
    expect(pickEffective(rows, new Date("2027-04-01"))?.value).toBe(18);
  });
  it("returns null before any rate starts", () => {
    expect(pickEffective(rows, new Date("2024-06-01"))).toBeNull();
  });
});

describe("decideCoupon", () => {
  const base: CouponRow = {
    code: "EARLYBIRD10",
    active: true,
    validFrom: new Date("2026-01-01"),
    validTo: new Date("2027-12-31"),
    discountPercent: 10,
    discountFlat: null,
    minDaysBeforeDeparture: 60,
  };
  const asOf = new Date("2026-12-01T00:00:00Z");

  it("applies when booked far enough ahead", () => {
    expect(decideCoupon("earlybird10", base, asOf, new Date("2027-02-15T00:00:00Z"))).toEqual({ applied: true, code: "EARLYBIRD10", discountPercent: 10 });
  });
  it("refuses an early-bird code too close to departure", () => {
    const d = decideCoupon("EARLYBIRD10", base, asOf, new Date("2027-01-15T00:00:00Z"));
    expect(d.applied).toBe(false);
    if (!d.applied) expect(d.reason).toMatch(/60\+ days/);
  });
  it("refuses unknown, inactive, not-yet-valid and expired codes", () => {
    const far = new Date("2027-06-01");
    expect(decideCoupon("NOPE", null, asOf, far).applied).toBe(false);
    expect(decideCoupon("X", { ...base, active: false }, asOf, far).applied).toBe(false);
    expect(decideCoupon("X", { ...base, validFrom: new Date("2027-01-01") }, asOf, far).applied).toBe(false);
    expect(decideCoupon("X", { ...base, validTo: new Date("2026-11-30") }, asOf, far).applied).toBe(false);
  });
  it("applies a flat coupon with no lead-time rule", () => {
    expect(decideCoupon("FLAT2000", { ...base, discountPercent: null, discountFlat: 200_000, minDaysBeforeDeparture: null }, asOf, new Date("2026-12-05"))).toEqual({
      applied: true,
      code: "FLAT2000",
      discountFlat: 200_000,
    });
  });
});

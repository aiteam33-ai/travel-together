import { prisma } from "../db/client";

// ---------------------------------------------------------------------------
// Pure rules (unit-tested in rules.test.ts)
// ---------------------------------------------------------------------------

/**
 * Effective-dated settings: the row that applies on `asOf` is the latest one
 * whose effectiveFrom is on or before `asOf`. A row scheduled for a future
 * date does NOT apply yet.
 */
export function pickEffective<T extends { effectiveFrom: Date }>(rows: T[], asOf: Date): T | null {
  let best: T | null = null;
  for (const r of rows) {
    if (r.effectiveFrom.getTime() <= asOf.getTime() && (!best || r.effectiveFrom > best.effectiveFrom)) best = r;
  }
  return best;
}

export interface CouponRow {
  code: string;
  active: boolean;
  validFrom: Date;
  validTo: Date;
  discountPercent: number | null;
  discountFlat: number | null;
  minDaysBeforeDeparture: number | null;
}

export type CouponDecision =
  | { applied: true; code: string; discountPercent?: number; discountFlat?: number }
  | { applied: false; code: string; reason: string };

const DAY_MS = 24 * 60 * 60 * 1000;

/** Whether a coupon applies to a booking made on `asOf` for a departure on `departureStart`. */
export function decideCoupon(code: string, coupon: CouponRow | null, asOf: Date, departureStart: Date): CouponDecision {
  const c = code.trim().toUpperCase();
  if (!coupon || !coupon.active) return { applied: false, code: c, reason: "This code isn't valid." };
  if (asOf < coupon.validFrom) return { applied: false, code: c, reason: "This code isn't active yet." };
  if (asOf > coupon.validTo) return { applied: false, code: c, reason: "This code has expired." };
  if (coupon.minDaysBeforeDeparture) {
    const daysAhead = Math.floor((departureStart.getTime() - asOf.getTime()) / DAY_MS);
    if (daysAhead < coupon.minDaysBeforeDeparture) {
      return { applied: false, code: c, reason: `Only for bookings made ${coupon.minDaysBeforeDeparture}+ days before departure.` };
    }
  }
  return {
    applied: true,
    code: c,
    ...(coupon.discountPercent ? { discountPercent: coupon.discountPercent } : {}),
    ...(coupon.discountFlat ? { discountFlat: coupon.discountFlat } : {}),
  };
}

// ---------------------------------------------------------------------------
// Database lookups (all as of a given date)
// ---------------------------------------------------------------------------

export async function getTaxRate(key: "GST_RATE" | "TCS_RATE_INTL" | "TCS_RATE_DOMESTIC", asOf: Date = new Date()): Promise<number> {
  const rows = await prisma.taxConfig.findMany({ where: { key, effectiveFrom: { lte: asOf } }, orderBy: { effectiveFrom: "desc" }, take: 1 });
  return pickEffective(rows, asOf)?.value ?? 0;
}

export async function getPricingConfig(key: string, asOf: Date = new Date()): Promise<number> {
  const rows = await prisma.pricingConfig.findMany({ where: { key, effectiveFrom: { lte: asOf } }, orderBy: { effectiveFrom: "desc" }, take: 1 });
  return pickEffective(rows, asOf)?.value ?? 0;
}

export async function getEmiOptions() {
  const rows = await prisma.emiConfig.findMany({ orderBy: { months: "asc" } });
  return rows.map((r) => ({ months: r.months, annualInterestRate: r.annualInterestRate }));
}

export async function getCouponDecision(code: string, asOf: Date, departureStart: Date): Promise<CouponDecision> {
  const row = await prisma.coupon.findUnique({ where: { code: code.trim().toUpperCase() } });
  return decideCoupon(code, row, asOf, departureStart);
}

export async function getGroupDiscountTiers(asOf: Date = new Date()) {
  const rows = await prisma.groupDiscountTier.findMany({ where: { active: true, effectiveFrom: { lte: asOf } }, orderBy: { minTravellers: "asc" } });
  // One tier per group size: the latest version effective on `asOf`.
  const bySize = new Map<number, (typeof rows)[number]>();
  for (const r of rows) {
    const cur = bySize.get(r.minTravellers);
    if (!cur || r.effectiveFrom > cur.effectiveFrom) bySize.set(r.minTravellers, r);
  }
  return [...bySize.values()]
    .sort((a, b) => a.minTravellers - b.minTravellers)
    .map((r) => ({ minTravellers: r.minTravellers, discountPerPersonPaise: r.discountPerPersonPaise }));
}

export const SPEND_PRESET_KEYS: Record<string, string> = {
  BUDGET: "SPEND_BUDGET_PER_DAY",
  COMFORT: "SPEND_COMFORT_PER_DAY",
  PREMIUM: "SPEND_PREMIUM_PER_DAY",
};

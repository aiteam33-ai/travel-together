import { prisma } from "../db/client";
import { DEPARTURE_CITY_LABELS, type DepartureCityCode } from "./constants";
import { getTaxRate, getPricingConfig, getEmiOptions, getCouponDecision, getGroupDiscountTiers, SPEND_PRESET_KEYS } from "./config";
import type { PricingEngineInput, TravellerCounts, AddOnSelections, JoiningTravelSelection, SpendPreset, CouponResult } from "./types";

/**
 * What a customer can choose. Deliberately contains NO prices: every amount
 * (tour price, travel fares, insurance, taxes, coupons) is looked up on the
 * server, so a tampered request can't change what's charged.
 */
export interface CalculatorRequestInput {
  departureId: string;
  departureCity: string; // DepartureCityCode or "JOIN_AT_DESTINATION"
  travellers: TravellerCounts;
  joiningMode?: string;
  addOns: { travelInsurance?: boolean; visaFees?: boolean };
  spendPreset: SpendPreset;
  couponCode?: string;
  amountDuePercentNow: number;
}

export class PricingRequestError extends Error {}

/**
 * Assembles a PricingEngineInput from database state + a customer's choices,
 * using the rates, tiers and coupon rules in effect on `asOf` (default: now).
 * Use it through `quoteTrip` in lib/pricing.ts.
 */
export async function buildPricingInput(req: CalculatorRequestInput, asOf: Date = new Date()): Promise<PricingEngineInput> {
  const departure = await prisma.departure.findUnique({
    where: { id: req.departureId },
    include: { tour: true, cityPrices: true },
  });
  if (!departure) throw new PricingRequestError("This departure doesn't exist.");

  const joiningAtDestination = req.departureCity === "JOIN_AT_DESTINATION";
  let departureCityPricePerPerson = departure.basePricePerPerson;
  let childWithBedPrice: number | undefined;
  let childNoBedPrice: number | undefined;
  let infantPrice: number | undefined;
  let singleSupplementPerRoom = Math.round(departure.basePricePerPerson * 0.35);

  if (!joiningAtDestination) {
    const cityPrice = departure.cityPrices.find((c) => c.city === req.departureCity);
    if (!cityPrice) throw new PricingRequestError("This departure doesn't leave from that city.");
    departureCityPricePerPerson = cityPrice.pricePerPerson;
    childWithBedPrice = cityPrice.childWithBedPrice ?? undefined;
    childNoBedPrice = cityPrice.childNoBedPrice ?? undefined;
    infantPrice = cityPrice.infantPrice ?? undefined;
    singleSupplementPerRoom = cityPrice.singleSupplement;
  }

  let joiningTravel: JoiningTravelSelection = { joiningAtDestination: false };
  if (joiningAtDestination && req.joiningMode) {
    let estimatedFarePerPerson = 0;
    if (req.joiningMode !== "OWN_ARRANGEMENT") {
      // Home city is unknown when joining at the destination, so a
      // representative fare from Delhi (fare table) is used as the estimate.
      const fareRow = await prisma.fareTableEntry.findFirst({ where: { fromCity: "DELHI", mode: req.joiningMode } });
      estimatedFarePerPerson = fareRow?.pricePerPerson ?? 0;
    }
    joiningTravel = { joiningAtDestination: true, mode: req.joiningMode as JoiningTravelSelection["mode"], estimatedFarePerPerson };
  }

  const [gstRatePercent, tcsRatePercent, emiMonthsOptions, groupDiscountTiers] = await Promise.all([
    getTaxRate("GST_RATE", asOf),
    getTaxRate(departure.tour.isInternational ? "TCS_RATE_INTL" : "TCS_RATE_DOMESTIC", asOf),
    getEmiOptions(),
    getGroupDiscountTiers(asOf),
  ]);

  const spendKey = SPEND_PRESET_KEYS[req.spendPreset] ?? SPEND_PRESET_KEYS.COMFORT;
  const perDayPerPerson = await getPricingConfig(spendKey, asOf);

  const addOns: AddOnSelections = {
    travelInsurance: req.addOns.travelInsurance ?? false,
    visaFees: req.addOns.visaFees ?? false,
    excursionIds: [],
    excursionsTotal: 0,
    roomUpgrade: false,
    roomUpgradePricePerRoom: 0,
    homeCityAirportTransfer: false,
  };
  const insurancePerPersonPerDay = addOns.travelInsurance ? await getPricingConfig("INSURANCE_PER_PERSON_PER_DAY", asOf) : 0;

  let coupon: CouponResult | undefined;
  let couponDiscountPercent: number | undefined;
  let couponDiscountFlat: number | undefined;
  if (req.couponCode?.trim()) {
    const decision = await getCouponDecision(req.couponCode, asOf, departure.startDate);
    if (decision.applied) {
      coupon = { code: decision.code, applied: true };
      couponDiscountPercent = decision.discountPercent;
      couponDiscountFlat = decision.discountFlat;
    } else {
      coupon = { code: decision.code, applied: false, reason: decision.reason };
    }
  }

  let foreignCurrency: PricingEngineInput["foreignCurrency"];
  if (departure.tour.isInternational) {
    const rate = await getPricingConfig("FOREIGN_CURRENCY_RATE_USD", asOf);
    if (rate > 0) foreignCurrency = { code: "USD", rateToInr: rate };
  }

  return {
    tourId: departure.tourId,
    departureId: departure.id,
    isInternational: departure.tour.isInternational,
    departureCityPricePerPerson,
    tourPricePerPerson: departure.basePricePerPerson,
    departureCityLabel: DEPARTURE_CITY_LABELS[req.departureCity as DepartureCityCode] ?? req.departureCity,
    departureStartDate: departure.startDate.toISOString(),
    asOf: asOf.toISOString(),
    childWithBedPrice,
    childNoBedPrice,
    infantPrice,
    singleSupplementPerRoom,
    travellers: req.travellers,
    joiningTravel,
    addOns,
    insurancePerPersonPerDay,
    personalSpending: { preset: req.spendPreset, perDayPerPerson, days: departure.tour.durationDays },
    coupon,
    couponDiscountPercent,
    couponDiscountFlat,
    gstRatePercent,
    tcsRatePercent,
    emiMonthsOptions,
    groupDiscountTiers,
    foreignCurrency,
    amountDuePercentNow: req.amountDuePercentNow,
  };
}

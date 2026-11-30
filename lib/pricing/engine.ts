import { BALANCE_DUE_DAYS_BEFORE_DEPARTURE, BOOKING_AMOUNT_PERCENT } from "./constants";
import type {
  PricingEngineInput,
  PricingEngineOutput,
  LineItem,
  EmiOption,
} from "./types";

function round(n: number) {
  return Math.round(n);
}

/**
 * Pure pricing function. No I/O. Tour page, calculator, checkout and invoice
 * must all call this with the same inputs to get the same rupee figure.
 */
export function computePricing(input: PricingEngineInput): PricingEngineOutput {
  const t = input.travellers;
  const totalTravellers = t.adults + t.childrenWithBed + t.childrenWithoutBed + t.infants;

  const paidToUs: LineItem[] = [];

  const adultsLabel = `${t.adults} adult${t.adults === 1 ? "" : "s"}`;
  const tourPrice = input.tourPricePerPerson;
  if (tourPrice !== undefined && tourPrice < input.departureCityPricePerPerson) {
    // Show the travel from the departure city as its own line.
    paidToUs.push({ label: `Tour price (${adultsLabel})`, amount: t.adults * tourPrice, isEstimate: false });
    paidToUs.push({
      label: `Travel from ${input.departureCityLabel ?? "your city"} (${adultsLabel})`,
      amount: t.adults * (input.departureCityPricePerPerson - tourPrice),
      isEstimate: false,
    });
  } else {
    paidToUs.push({ label: `Tour price (${adultsLabel})`, amount: t.adults * input.departureCityPricePerPerson, isEstimate: false });
  }

  if (t.childrenWithBed > 0) {
    const price = input.childWithBedPrice ?? input.departureCityPricePerPerson;
    paidToUs.push({ label: `Children with bed (${t.childrenWithBed})`, amount: t.childrenWithBed * price, isEstimate: false });
  }
  if (t.childrenWithoutBed > 0) {
    const price = input.childNoBedPrice ?? round(input.departureCityPricePerPerson * 0.7);
    paidToUs.push({ label: `Children without bed (${t.childrenWithoutBed})`, amount: t.childrenWithoutBed * price, isEstimate: false });
  }
  if (t.infants > 0) {
    const price = input.infantPrice ?? 0;
    paidToUs.push({ label: `Infants (${t.infants})`, amount: t.infants * price, isEstimate: false });
  }

  if (t.singleOccupancyRooms > 0) {
    paidToUs.push({
      label: `Single occupancy supplement (${t.singleOccupancyRooms} room${t.singleOccupancyRooms === 1 ? "" : "s"})`,
      amount: t.singleOccupancyRooms * input.singleSupplementPerRoom,
      isEstimate: false,
    });
  }

  if (input.joiningTravel.joiningAtDestination && input.joiningTravel.mode && input.joiningTravel.mode !== "OWN_ARRANGEMENT") {
    const fare = input.joiningTravel.estimatedFarePerPerson ?? 0;
    paidToUs.push({
      label: `Travel to join tour (${input.joiningTravel.mode}, estimated)`,
      amount: fare * t.adults + fare * t.childrenWithBed,
      isEstimate: true,
    });
  }

  if (input.addOns.travelInsurance) {
    // Every traveller (infants included) for every day of the tour.
    const insurance = (input.insurancePerPersonPerDay ?? 0) * input.personalSpending.days * totalTravellers;
    paidToUs.push({ label: `Travel insurance (${totalTravellers} × ${input.personalSpending.days} days)`, amount: insurance, isEstimate: true });
  }
  if (input.addOns.visaFees && input.isInternational) {
    paidToUs.push({ label: "Visa fees", amount: 0, isEstimate: true });
  }
  if (input.addOns.excursionsTotal > 0) {
    paidToUs.push({ label: "Optional excursions", amount: input.addOns.excursionsTotal, isEstimate: false });
  }
  if (input.addOns.roomUpgrade) {
    paidToUs.push({ label: "Room upgrade", amount: input.addOns.roomUpgradePricePerRoom * t.rooms, isEstimate: false });
  }
  if (input.addOns.homeCityAirportTransfer) {
    paidToUs.push({ label: "Home-city airport transfers", amount: 0, isEstimate: true });
  }

  // Group discount: per-paying-traveller saving once the party is large enough.
  // Tiers are admin-editable with effective dates (see lib/pricing/config.ts);
  // we always apply the single best-matching tier (highest minTravellers met).
  const payingTravellers = t.adults + t.childrenWithBed + t.childrenWithoutBed;
  const tiers = [...(input.groupDiscountTiers ?? [])].sort((a, b) => a.minTravellers - b.minTravellers);
  const matchedTier = [...tiers].reverse().find((tier) => payingTravellers >= tier.minTravellers);
  const nextTier = tiers.find((tier) => payingTravellers < tier.minTravellers);

  if (matchedTier && matchedTier.discountPerPersonPaise > 0) {
    const groupDiscountAmount = matchedTier.discountPerPersonPaise * payingTravellers;
    paidToUs.push({
      label: `Group saving (${matchedTier.minTravellers}+ travellers)`,
      amount: -groupDiscountAmount,
      isEstimate: false,
    });
  }

  let paidToUsSubtotal = paidToUs.reduce((s, l) => s + l.amount, 0);

  // Coupon discount applied before tax
  let discount = 0;
  if (input.couponDiscountPercent) {
    discount += round(paidToUsSubtotal * (input.couponDiscountPercent / 100));
  }
  if (input.couponDiscountFlat) {
    discount += input.couponDiscountFlat;
  }
  if (discount > 0) {
    paidToUs.push({ label: "Coupon / early-bird discount", amount: -discount, isEstimate: false });
    paidToUsSubtotal -= discount;
  }

  const taxes: LineItem[] = [];
  const gst = round(paidToUsSubtotal * (input.gstRatePercent / 100));
  taxes.push({ label: `GST (${input.gstRatePercent}%)`, amount: gst, isEstimate: false });

  let tcs = 0;
  if (input.isInternational && input.tcsRatePercent > 0) {
    tcs = round(paidToUsSubtotal * (input.tcsRatePercent / 100));
    taxes.push({
      label: `TCS (${input.tcsRatePercent}%) — adjustable against your income tax, not an extra fee`,
      amount: tcs,
      isEstimate: false,
    });
  }
  const taxesSubtotal = gst + tcs;

  const ownSpending: LineItem[] = [];
  const spendTotal = input.personalSpending.perDayPerPerson * input.personalSpending.days * (t.adults + t.childrenWithBed + t.childrenWithoutBed);
  ownSpending.push({
    label: `Personal spending (${input.personalSpending.preset.toLowerCase()} estimate, ${input.personalSpending.days} days)`,
    amount: spendTotal,
    isEstimate: true,
  });
  const ownSpendingSubtotal = ownSpending.reduce((s, l) => s + l.amount, 0);

  const grandTotal = paidToUsSubtotal + taxesSubtotal;
  const grandTotalWithOwnSpending = grandTotal + ownSpendingSubtotal;

  // Payment schedule: booking amount now, balance by N days before
  // departure — or everything now if we're already inside that window.
  let balanceDueDate: string | null = null;
  let fullPaymentRequired = false;
  if (input.departureStartDate) {
    const due = new Date(input.departureStartDate);
    due.setUTCDate(due.getUTCDate() - BALANCE_DUE_DAYS_BEFORE_DEPARTURE);
    const asOf = input.asOf ? new Date(input.asOf) : new Date();
    if (due.getTime() <= asOf.getTime()) fullPaymentRequired = true;
    else balanceDueDate = due.toISOString();
  }
  const bookingNow = fullPaymentRequired ? grandTotal : round((grandTotal * BOOKING_AMOUNT_PERCENT) / 100);
  const paymentSchedule = {
    bookingAmount: bookingNow,
    balance: grandTotal - bookingNow,
    balanceDueDate: fullPaymentRequired ? null : balanceDueDate,
    fullPaymentRequired,
    bookingPercent: BOOKING_AMOUNT_PERCENT,
  };

  // "Pay now" choice (booking amount or full); forced to full inside the window.
  const amountDueNow = fullPaymentRequired ? grandTotal : round(grandTotal * (input.amountDuePercentNow / 100));
  const amountDueLater = grandTotal - amountDueNow;

  const emiOptions: EmiOption[] = input.emiMonthsOptions.map(({ months, annualInterestRate }) => {
    const monthlyRate = annualInterestRate / 12 / 100;
    const principal = grandTotal;
    let monthlyAmount: number;
    if (monthlyRate === 0) {
      monthlyAmount = round(principal / months);
    } else {
      const factor = Math.pow(1 + monthlyRate, months);
      monthlyAmount = round((principal * monthlyRate * factor) / (factor - 1));
    }
    const totalPayable = monthlyAmount * months;
    return { months, monthlyAmount, totalPayable, totalInterest: totalPayable - principal };
  });

  const result: PricingEngineOutput = {
    paidToUs,
    paidToUsSubtotal,
    taxes,
    taxesSubtotal,
    ownSpending,
    ownSpendingSubtotal,
    grandTotal,
    grandTotalWithOwnSpending,
    costPerPerson: totalTravellers > 0 ? round(grandTotal / totalTravellers) : 0,
    costPerDay: input.personalSpending.days > 0 ? round(grandTotal / input.personalSpending.days) : 0,
    amountDueNow,
    amountDueLater,
    ...(amountDueLater > 0 && balanceDueDate ? { dueLaterDate: balanceDueDate } : {}),
    paymentSchedule,
    ...(input.coupon ? { coupon: input.coupon } : {}),
    emiOptions,
    totalTravellers,
    groupDiscount: {
      applied: !!matchedTier,
      perPersonAmount: matchedTier?.discountPerPersonPaise ?? 0,
      travellersToNextTier: nextTier ? nextTier.minTravellers - payingTravellers : null,
      nextTierDiscountPerPerson: nextTier?.discountPerPersonPaise ?? null,
    },
  };

  if (input.foreignCurrency) {
    result.foreignCurrencyEquivalent = {
      code: input.foreignCurrency.code,
      amount: round((grandTotal / 100) / input.foreignCurrency.rateToInr),
    };
  }

  return result;
}

// THE pricing entry point. The calculator, tour pages, checkout, group
// estimates and quote PDFs all price trips through `quoteTrip`, so every
// screen shows the same figures and the server always recomputes the total
// itself (it never trusts an amount sent by the browser).
import { buildPricingInput, PricingRequestError, type CalculatorRequestInput } from "./pricing/build-input";
import { computePricing } from "./pricing/engine";
import type { PricingEngineInput, PricingEngineOutput } from "./pricing/types";

export interface TripQuote {
  input: PricingEngineInput;
  output: PricingEngineOutput;
}

/**
 * Prices a trip with the rates, coupon rules and group tiers in effect on
 * `asOf` (default: now). Throws PricingRequestError for a choice that can't
 * be priced (unknown departure or city) — show its message to the customer.
 */
export async function quoteTrip(request: CalculatorRequestInput, opts: { asOf?: Date } = {}): Promise<TripQuote> {
  const input = await buildPricingInput(request, opts.asOf ?? new Date());
  return { input, output: computePricing(input) };
}

export { computePricing, PricingRequestError };
export type { CalculatorRequestInput };
export { BOOKING_AMOUNT_PERCENT, BALANCE_DUE_DAYS_BEFORE_DEPARTURE, bookingAmount } from "./pricing/constants";
export { formatRupees, formatDateIST } from "./pricing/format";

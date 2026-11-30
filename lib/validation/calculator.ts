import { z } from "zod";
import { TRAVEL_MODES } from "../pricing/constants";

export const travellerCountsSchema = z.object({
  adults: z.number().int().min(1).max(20),
  childrenWithBed: z.number().int().min(0).max(10),
  childrenWithoutBed: z.number().int().min(0).max(10),
  infants: z.number().int().min(0).max(5),
  rooms: z.number().int().min(1).max(10),
  singleOccupancyRooms: z.number().int().min(0).max(10),
});

export const calculatorRequestSchema = z.object({
  departureId: z.string().min(1),
  departureCity: z.string().min(1),
  travellers: travellerCountsSchema,
  joiningMode: z.enum(TRAVEL_MODES).optional(),
  // Choices only — no prices. Unknown keys (e.g. a price someone adds to the
  // request) are stripped by zod and never reach the pricing engine.
  addOns: z
    .object({
      travelInsurance: z.boolean().optional(),
      visaFees: z.boolean().optional(),
    })
    .default({}),
  spendPreset: z.enum(["BUDGET", "COMFORT", "PREMIUM"]).default("COMFORT"),
  couponCode: z.string().max(40).optional(),
  amountDuePercentNow: z.number().min(1).max(100).default(25),
});

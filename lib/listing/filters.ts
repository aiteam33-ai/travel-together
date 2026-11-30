// /tours filter state: every filter and the sort live in the URL query, so
// any results page is a shareable link. Shared by the page (server), the
// filter rail and the active-filter chips (client).
import {
  DEPARTURE_CITY_LABELS,
  INDIA_REGION_LABELS,
  type DepartureCityCode,
  type IndiaRegion,
} from "../pricing/constants";

export const FILTER_KEYS = [
  "destination",
  "category",
  "region",
  "country",
  "tag",
  "mealPlan",
  "city",
  "minBudget",
  "maxBudget",
  "durationMin",
  "durationMax",
  "difficulty",
  "month",
  "season",
  "sort",
] as const;
export type FilterKey = (typeof FILTER_KEYS)[number];
export type ListingParams = Partial<Record<FilterKey, string>>;

export const CATEGORY_LABELS: Record<string, string> = {
  DOMESTIC: "Domestic",
  INTERNATIONAL: "International",
  PILGRIMAGE: "Pilgrimage",
  TREK: "Trek",
};

// "Trek" is a category, not a traveller type, so it isn't offered here
// (same 5 tours either way — one name, one filter).
export const TRAVELLER_TYPE_FILTERS: { tag: string; label: string }[] = [
  { tag: "FAMILY", label: "Family" },
  { tag: "HONEYMOON", label: "Honeymoon" },
  { tag: "SENIOR_CITIZENS", label: "Senior Citizens" },
  { tag: "WOMEN_ONLY", label: "Women Only" },
  { tag: "PILGRIMAGE", label: "Pilgrimage" },
];

export const MEAL_PLAN_LABELS: Record<string, string> = { VEG: "Veg", JAIN: "Jain", NON_VEG: "Non-Veg" };

export const DURATION_CHIPS: { label: string; min?: number; max?: number }[] = [
  { label: "Up to 5 Days", max: 5 },
  { label: "6–8 Days", min: 6, max: 8 },
  { label: "9–11 Days", min: 9, max: 11 },
  { label: "12+ Days", min: 12 },
];

/** Budget slider bounds and step, in rupees per person. */
export const BUDGET_MIN = 0;
export const BUDGET_MAX = 210000;
export const BUDGET_STEP = 5000;

export const SORT_LABELS: Record<string, string> = {
  price_asc: "Price: Low to High",
  price_desc: "Price: High to Low",
  duration: "Duration",
};

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function formatRupeesShort(rupees: number): string {
  return `₹${rupees.toLocaleString("en-IN")}`;
}

/** Keeps only known, non-empty filter params. */
export function cleanParams(sp: Record<string, string | string[] | undefined>): ListingParams {
  const out: ListingParams = {};
  for (const k of FILTER_KEYS) {
    const v = sp[k];
    const s = Array.isArray(v) ? v[0] : v;
    if (s && s.trim()) out[k] = s.trim();
  }
  return out;
}

/** /tours link with `overrides` applied (undefined removes a key). */
export function listingHref(sp: ListingParams, overrides: Partial<Record<FilterKey, string | undefined>> = {}): string {
  const params = new URLSearchParams();
  for (const k of FILTER_KEYS) {
    const v = k in overrides ? overrides[k] : sp[k];
    if (v) params.set(k, v);
  }
  const q = params.toString();
  return q ? `/tours?${q}` : "/tours";
}

export function durationChipActive(sp: ListingParams, chip: (typeof DURATION_CHIPS)[number]): boolean {
  return (sp.durationMin ?? "") === (chip.min?.toString() ?? "") && (sp.durationMax ?? "") === (chip.max?.toString() ?? "");
}

/** Human-readable chips for every active filter, each with a link that removes it. */
export function activeFilterChips(sp: ListingParams): { label: string; removeHref: string }[] {
  const chips: { label: string; removeHref: string }[] = [];
  const add = (label: string, keys: FilterKey[]) =>
    chips.push({ label, removeHref: listingHref(sp, Object.fromEntries(keys.map((k) => [k, undefined]))) });

  if (sp.destination) add(`“${sp.destination}”`, ["destination"]);
  if (sp.category) add(CATEGORY_LABELS[sp.category] ?? sp.category, ["category", "country"]);
  if (sp.region) add(INDIA_REGION_LABELS[sp.region as IndiaRegion] ?? sp.region, ["region"]);
  if (sp.country) add(sp.country, ["country"]);
  if (sp.tag) add(TRAVELLER_TYPE_FILTERS.find((t) => t.tag === sp.tag)?.label ?? (sp.tag === "TREK" ? "Trek" : sp.tag), ["tag"]);
  if (sp.mealPlan) add(MEAL_PLAN_LABELS[sp.mealPlan] ?? sp.mealPlan, ["mealPlan"]);
  if (sp.city) add(`From ${DEPARTURE_CITY_LABELS[sp.city as DepartureCityCode] ?? sp.city}`, ["city"]);
  if (sp.minBudget || sp.maxBudget) {
    const min = Number(sp.minBudget || 0);
    const max = sp.maxBudget ? Number(sp.maxBudget) : null;
    const label = max ? (min > 0 ? `${formatRupeesShort(min)} – ${formatRupeesShort(max)}` : `Up to ${formatRupeesShort(max)}`) : `From ${formatRupeesShort(min)}`;
    add(label, ["minBudget", "maxBudget"]);
  }
  if (sp.durationMin || sp.durationMax) {
    const chip = DURATION_CHIPS.find((c) => durationChipActive(sp, c));
    add(chip?.label ?? `${sp.durationMin ?? "Any"}–${sp.durationMax ?? "any"} Days`, ["durationMin", "durationMax"]);
  }
  if (sp.difficulty) add(sp.difficulty.charAt(0) + sp.difficulty.slice(1).toLowerCase(), ["difficulty"]);
  if (sp.month) add(MONTHS[Number(sp.month) - 1] ?? sp.month, ["month"]);
  if (sp.season) add(sp.season.charAt(0) + sp.season.slice(1).toLowerCase(), ["season"]);
  return chips;
}

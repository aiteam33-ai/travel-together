import { describe, expect, it } from "vitest";
import { activeFilterChips, cleanParams, durationChipActive, DURATION_CHIPS, listingHref } from "./filters";

describe("listingHref", () => {
  it("keeps existing filters and applies overrides", () => {
    expect(listingHref({ category: "TREK", sort: "price_asc" }, { region: "NORTH" })).toBe("/tours?category=TREK&region=NORTH&sort=price_asc");
  });
  it("removes a key when overridden with undefined", () => {
    expect(listingHref({ category: "TREK", region: "NORTH" }, { region: undefined })).toBe("/tours?category=TREK");
  });
  it("returns bare /tours with no filters", () => {
    expect(listingHref({})).toBe("/tours");
  });
});

describe("cleanParams", () => {
  it("drops unknown and empty keys, trims values, takes the first array value", () => {
    expect(cleanParams({ category: " TREK ", junk: "x", region: "", tag: ["FAMILY", "HONEYMOON"] })).toEqual({ category: "TREK", tag: "FAMILY" });
  });
});

describe("activeFilterChips", () => {
  it("labels filters in Title Case with links that remove only that filter", () => {
    const chips = activeFilterChips({ category: "TREK", tag: "SENIOR_CITIZENS", maxBudget: "60000", city: "PUNE" });
    expect(chips.map((c) => c.label)).toEqual(["Trek", "Senior Citizens", "From Pune", "Up to ₹60,000"]);
    expect(chips[0].removeHref).toBe("/tours?tag=SENIOR_CITIZENS&city=PUNE&maxBudget=60000");
  });
  it("shows a budget range when both ends are set", () => {
    expect(activeFilterChips({ minBudget: "20000", maxBudget: "50000" })[0].label).toBe("₹20,000 – ₹50,000");
  });
  it("names a duration chip when the range matches one", () => {
    expect(activeFilterChips({ durationMin: "6", durationMax: "8" })[0].label).toBe("6–8 Days");
  });
});

describe("durationChipActive", () => {
  it("matches only the exact range", () => {
    const upTo5 = DURATION_CHIPS[0];
    expect(durationChipActive({ durationMax: "5" }, upTo5)).toBe(true);
    expect(durationChipActive({ durationMin: "1", durationMax: "5" }, upTo5)).toBe(false);
  });
});

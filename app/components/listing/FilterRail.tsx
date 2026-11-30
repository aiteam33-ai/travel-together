"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, SlidersHorizontal } from "lucide-react";
import { TOUR_CATEGORIES, INDIA_REGIONS, INDIA_REGION_LABELS, MEAL_PLAN_TYPES, DEPARTURE_CITIES, DEPARTURE_CITY_LABELS } from "@/lib/pricing/constants";
import { usePrefersReducedMotion } from "@/lib/motion/reduced-motion";
import {
  CATEGORY_LABELS,
  DURATION_CHIPS,
  MEAL_PLAN_LABELS,
  TRAVELLER_TYPE_FILTERS,
  durationChipActive,
  listingHref,
  type ListingParams,
} from "@/lib/listing/filters";
import BudgetRange from "./BudgetRange";

// Countries actually in the catalogue today (see lib/destinations.ts).
const INTERNATIONAL_COUNTRIES = ["Singapore", "Malaysia", "Thailand", "UAE", "Indonesia", "Vietnam", "Nepal", "Sri Lanka", "Maldives", "Japan", "Switzerland", "France"];

const OPTION = "flex min-h-11 items-center rounded-lg px-3 text-sm transition-colors";
const optionClass = (active: boolean) =>
  `${OPTION} ${active ? "bg-accent-soft font-semibold text-accent-strong" : "text-foreground hover:bg-accent-soft/60"}`;
const CHIP = "flex min-h-11 items-center justify-center rounded-full border px-3 text-sm font-medium transition-colors";
const chipClass = (active: boolean) =>
  `${CHIP} ${active ? "border-accent bg-accent text-white" : "border-border bg-surface hover:border-accent hover:text-accent"}`;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">{title}</legend>
      {children}
    </fieldset>
  );
}

function FilterContent({ sp, onNavigate }: { sp: ListingParams; onNavigate?: () => void }) {
  const router = useRouter();
  // Clicking the active option again clears that filter.
  const toggle = (key: keyof ListingParams, value: string) => listingHref(sp, { [key]: sp[key] === value ? undefined : value });

  return (
    <div className="space-y-7">
      <Section title="Category">
        <ul className="space-y-1">
          <li><Link onClick={onNavigate} className={optionClass(!sp.category)} href={listingHref(sp, { category: undefined, country: undefined })}>All</Link></li>
          {TOUR_CATEGORIES.map((c) => (
            <li key={c}>
              <Link onClick={onNavigate} className={optionClass(sp.category === c)} href={listingHref(sp, { category: sp.category === c ? undefined : c, country: undefined })}>
                {CATEGORY_LABELS[c]}
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      {sp.category === "INTERNATIONAL" ? (
        <Section title="Country">
          <ul className="space-y-1">
            <li><Link onClick={onNavigate} className={optionClass(!sp.country)} href={listingHref(sp, { country: undefined })}>All Countries</Link></li>
            {INTERNATIONAL_COUNTRIES.map((c) => (
              <li key={c}>
                <Link onClick={onNavigate} className={optionClass(sp.country === c)} href={toggle("country", c)}>{c}</Link>
              </li>
            ))}
          </ul>
        </Section>
      ) : (
        <Section title="Region">
          <ul className="space-y-1">
            <li><Link onClick={onNavigate} className={optionClass(!sp.region)} href={listingHref(sp, { region: undefined })}>Any Region</Link></li>
            {INDIA_REGIONS.map((r) => (
              <li key={r}>
                <Link onClick={onNavigate} className={optionClass(sp.region === r)} href={toggle("region", r)}>{INDIA_REGION_LABELS[r]}</Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="Budget per Person">
        <BudgetRange key={`${sp.minBudget ?? ""}-${sp.maxBudget ?? ""}`} sp={sp} onNavigate={onNavigate} />
      </Section>

      <Section title="Duration">
        <div className="grid grid-cols-2 gap-2">
          {DURATION_CHIPS.map((chip) => {
            const active = durationChipActive(sp, chip);
            return (
              <Link
                key={chip.label}
                onClick={onNavigate}
                className={chipClass(active)}
                aria-pressed={active}
                href={listingHref(sp, active ? { durationMin: undefined, durationMax: undefined } : { durationMin: chip.min?.toString(), durationMax: chip.max?.toString() })}
              >
                {chip.label}
              </Link>
            );
          })}
        </div>
      </Section>

      <Section title="Traveller Type">
        <div className="flex flex-wrap gap-2">
          {TRAVELLER_TYPE_FILTERS.map(({ tag, label }) => (
            <Link key={tag} onClick={onNavigate} className={chipClass(sp.tag === tag)} aria-pressed={sp.tag === tag} href={toggle("tag", tag)}>
              {label}
            </Link>
          ))}
        </div>
      </Section>

      <Section title="Meal Plan">
        <div className="flex flex-wrap gap-2">
          {MEAL_PLAN_TYPES.map((m) => (
            <Link key={m} onClick={onNavigate} className={chipClass(sp.mealPlan === m)} aria-pressed={sp.mealPlan === m} href={toggle("mealPlan", m)}>
              {MEAL_PLAN_LABELS[m]}
            </Link>
          ))}
        </div>
      </Section>

      <Section title="Leaving From">
        <label className="sr-only" htmlFor={`city-${onNavigate ? "sheet" : "rail"}`}>Departure city</label>
        <select
          id={`city-${onNavigate ? "sheet" : "rail"}`}
          value={sp.city ?? ""}
          onChange={(e) => {
            router.push(listingHref(sp, { city: e.target.value || undefined }), { scroll: false });
            onNavigate?.();
          }}
          className="min-h-11 w-full rounded-lg border border-border bg-background px-3 text-sm"
        >
          <option value="">Any City</option>
          {DEPARTURE_CITIES.map((c) => (
            <option key={c} value={c}>{DEPARTURE_CITY_LABELS[c]}</option>
          ))}
        </select>
      </Section>
    </div>
  );
}

export default function FilterRail({ sp, activeCount }: { sp: ListingParams; activeCount: number }) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const reduced = usePrefersReducedMotion();

  return (
    <>
      <aside aria-label="Filters" className="hidden lg:sticky lg:top-24 lg:block lg:h-fit lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto lg:pb-6 lg:pr-2">
        <FilterContent sp={sp} />
      </aside>

      <button
        type="button"
        onClick={() => setSheetOpen(true)}
        className="flex min-h-11 items-center gap-2 self-start rounded-full border border-border bg-surface px-4 text-sm font-semibold press-feedback lg:hidden"
      >
        <SlidersHorizontal size={16} aria-hidden="true" /> Filters
        {activeCount > 0 && (
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-xs text-white">{activeCount}</span>
        )}
      </button>

      <AnimatePresence>
        {sheetOpen && (
          <>
            <motion.div
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduced ? undefined : { opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/40 lg:hidden"
              onClick={() => setSheetOpen(false)}
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Filters"
              initial={reduced ? false : { y: "100%" }}
              animate={{ y: 0 }}
              exit={reduced ? undefined : { y: "100%" }}
              transition={{ duration: 0.3 }}
              className="fixed inset-x-0 bottom-0 z-50 max-h-[85vh] overflow-y-auto rounded-t-2xl bg-surface-raised p-5 lg:hidden"
            >
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold">Filters</h2>
                <button type="button" onClick={() => setSheetOpen(false)} aria-label="Close filters" className="flex min-h-11 min-w-11 items-center justify-center">
                  <X size={20} />
                </button>
              </div>
              <FilterContent sp={sp} onNavigate={() => setSheetOpen(false)} />
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

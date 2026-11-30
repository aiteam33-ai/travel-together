"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BUDGET_MAX, BUDGET_MIN, BUDGET_STEP, formatRupeesShort, listingHref, type ListingParams } from "@/lib/listing/filters";

// Two-handle budget slider (₹ per person). The URL updates when a handle is
// released (or on keyboard change), not on every pixel of a drag. The parent
// keys it by the URL's budget so chips, Clear all and Back reset it.
export default function BudgetRange({ sp, onNavigate }: { sp: ListingParams; onNavigate?: () => void }) {
  const router = useRouter();
  const initialMin = Number(sp.minBudget || BUDGET_MIN);
  const initialMax = Number(sp.maxBudget || BUDGET_MAX);
  const [min, setMin] = useState(initialMin);
  const [max, setMax] = useState(initialMax);

  function commit(nextMin = min, nextMax = max) {
    const href = listingHref(sp, {
      minBudget: nextMin > BUDGET_MIN ? String(nextMin) : undefined,
      maxBudget: nextMax < BUDGET_MAX ? String(nextMax) : undefined,
    });
    router.push(href, { scroll: false });
    onNavigate?.();
  }

  const pct = (v: number) => ((v - BUDGET_MIN) / (BUDGET_MAX - BUDGET_MIN)) * 100;
  const label = `${formatRupeesShort(min)} – ${max >= BUDGET_MAX ? `${formatRupeesShort(BUDGET_MAX)}+` : formatRupeesShort(max)}`;

  return (
    <div>
      <p className="mb-3 text-sm font-medium tabular-nums" aria-live="polite">{label}</p>
      <div className="relative h-8">
        <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-border" aria-hidden="true" />
        <div
          className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-accent"
          style={{ left: `${pct(min)}%`, right: `${100 - pct(max)}%` }}
          aria-hidden="true"
        />
        <input
          type="range"
          aria-label="Minimum budget per person"
          aria-valuetext={formatRupeesShort(min)}
          min={BUDGET_MIN}
          max={BUDGET_MAX}
          step={BUDGET_STEP}
          value={min}
          onChange={(e) => setMin(Math.min(Number(e.target.value), max - BUDGET_STEP))}
          onPointerUp={() => commit()}
          onKeyUp={() => commit()}
          className="range-thumb pointer-events-none absolute inset-0 w-full appearance-none bg-transparent"
        />
        <input
          type="range"
          aria-label="Maximum budget per person"
          aria-valuetext={max >= BUDGET_MAX ? "No maximum" : formatRupeesShort(max)}
          min={BUDGET_MIN}
          max={BUDGET_MAX}
          step={BUDGET_STEP}
          value={max}
          onChange={(e) => setMax(Math.max(Number(e.target.value), min + BUDGET_STEP))}
          onPointerUp={() => commit()}
          onKeyUp={() => commit()}
          className="range-thumb pointer-events-none absolute inset-0 w-full appearance-none bg-transparent"
        />
      </div>
    </div>
  );
}

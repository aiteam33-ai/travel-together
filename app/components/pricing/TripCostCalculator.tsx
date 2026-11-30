"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Minus, Plus, Bookmark, Download, MessageCircle, ArrowRight } from "lucide-react";
import PriceBreakdown from "./PriceBreakdown";
import GroupSavingBar from "./GroupSavingBar";
import { DEPARTURE_CITIES, DEPARTURE_CITY_LABELS, TRAVEL_MODES, SPEND_PRESETS, BOOKING_AMOUNT_PERCENT } from "@/lib/pricing/constants";
import { formatDateIST, formatRupees } from "@/lib/pricing/format";
import type { PricingEngineOutput } from "@/lib/pricing/types";

interface DepartureOption {
  id: string;
  startDate: string;
  seatsLeft: number;
}

const SPEND_LABELS: Record<string, string> = { BUDGET: "Budget", COMFORT: "Comfort", PREMIUM: "Premium" };
const MODE_LABELS: Record<string, string> = {
  FLIGHT: "Flight",
  TRAIN_SLEEPER: "Train (Sleeper)",
  TRAIN_3AC: "Train (3AC)",
  TRAIN_2AC: "Train (2AC)",
  TRAIN_1AC: "Train (1AC)",
  VANDE_BHARAT_CC: "Vande Bharat (Chair Car)",
  OWN_ARRANGEMENT: "My own arrangement",
};
const num = (v: string | null, fallback: number) => (v !== null && !Number.isNaN(Number(v)) ? Number(v) : fallback);

// Query keys this calculator owns; anything else in the URL (e.g. tourSlug
// on /trip-cost-calculator) is left alone when it updates the link.
const OWN_KEYS = ["departureId", "city", "adults", "cwb", "cnb", "infants", "rooms", "singleRooms", "mode", "insurance", "visa", "spend", "coupon", "dueNow"];

export default function TripCostCalculator({
  tourId,
  tourSlug,
  tourTitle,
  isInternational,
  departures,
  compact = false,
  onStateChange,
  groupId,
  defaultAdults,
}: {
  tourId: string;
  /** When set, shows "View full tour details" carrying the chosen departure and city. */
  tourSlug?: string;
  /** Used in the WhatsApp share text. */
  tourTitle?: string;
  isInternational: boolean;
  departures: DepartureOption[];
  compact?: boolean;
  onStateChange?: (state: { output: PricingEngineOutput | null; adults: number; departureId: string }) => void;
  groupId?: string;
  defaultAdults?: number;
}) {
  const router = useRouter();

  // Renders with defaults on the server, then picks up a shared link's
  // settings once mounted. (Reading them with useSearchParams would stop
  // pre-built pages from rendering this calculator on the server at all —
  // it popped in late and shifted the page.)
  const [ready, setReady] = useState(false);
  const [departureId, setDepartureId] = useState(departures[0]?.id ?? "");
  const [city, setCity] = useState("MUMBAI");
  const [adults, setAdults] = useState(Math.max(1, defaultAdults ?? 2));
  const [childrenWithBed, setChildrenWithBed] = useState(0);
  const [childrenWithoutBed, setChildrenWithoutBed] = useState(0);
  const [infants, setInfants] = useState(0);
  const [rooms, setRooms] = useState(1);
  const [singleRooms, setSingleRooms] = useState(0);
  const [joiningMode, setJoiningMode] = useState("FLIGHT");
  const [travelInsurance, setTravelInsurance] = useState(false);
  const [visaFees, setVisaFees] = useState(false);
  const [spendPreset, setSpendPreset] = useState<"BUDGET" | "COMFORT" | "PREMIUM">("COMFORT");
  const [couponCode, setCouponCode] = useState("");
  const [amountDuePercentNow, setAmountDuePercentNow] = useState(BOOKING_AMOUNT_PERCENT);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    /* eslint-disable react-hooks/set-state-in-effect -- one-time read of the shared link's settings on mount */
    const dep = q.get("departureId");
    if (dep && departures.some((d) => d.id === dep)) setDepartureId(dep);
    const c = q.get("city");
    if (c && (DEPARTURE_CITIES as readonly string[]).includes(c)) setCity(c);
    if (q.has("adults")) setAdults(Math.max(1, num(q.get("adults"), 2)));
    if (q.has("cwb")) setChildrenWithBed(num(q.get("cwb"), 0));
    if (q.has("cnb")) setChildrenWithoutBed(num(q.get("cnb"), 0));
    if (q.has("infants")) setInfants(num(q.get("infants"), 0));
    if (q.has("rooms")) setRooms(Math.max(1, num(q.get("rooms"), 1)));
    if (q.has("singleRooms")) setSingleRooms(num(q.get("singleRooms"), 0));
    if (q.get("mode")) setJoiningMode(q.get("mode")!);
    setTravelInsurance(q.get("insurance") === "1");
    setVisaFees(q.get("visa") === "1");
    const sp = (["BUDGET", "COMFORT", "PREMIUM"] as const).find((p) => p === q.get("spend"));
    if (sp) setSpendPreset(sp);
    if (q.get("coupon")) setCouponCode(q.get("coupon")!);
    if (q.get("dueNow") === "100") setAmountDuePercentNow(100);
    setReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [output, setOutput] = useState<PricingEngineOutput | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);

  const joiningAtDestination = city === "JOIN_AT_DESTINATION";
  const travellers = { adults, childrenWithBed, childrenWithoutBed, infants, rooms, singleOccupancyRooms: Math.min(singleRooms, rooms) };
  const requestBody = {
    departureId,
    departureCity: city,
    travellers,
    joiningMode: joiningAtDestination ? joiningMode : undefined,
    addOns: { travelInsurance, visaFees },
    spendPreset,
    couponCode: couponCode || undefined,
    amountDuePercentNow,
  };

  useEffect(() => {
    if (!ready || !departureId) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- standard fetch-on-change pattern
    setLoading(true);
    setError(null);
    const controller = new AbortController();

    // Debounced so a burst of changes (adults++, typing a coupon) settles
    // into a single request.
    const debounce = setTimeout(() => {
      fetch("/api/pricing/calculate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify(requestBody),
      })
        .then(async (res) => {
          const data = await res.json();
          if (!res.ok) throw new Error(data.error?.formErrors?.[0] ?? "Could not calculate pricing.");
          setOutput(data.output);
          onStateChange?.({ output: data.output, adults, departureId });
        })
        .catch((e) => {
          if (e.name !== "AbortError") setError(e.message);
        })
        .finally(() => setLoading(false));
    }, 350);

    // Keep the link shareable: write our state into the URL, keeping any
    // other query keys (tourSlug) intact.
    const params = new URLSearchParams(window.location.search);
    OWN_KEYS.forEach((k) => params.delete(k));
    params.set("departureId", departureId);
    params.set("city", city);
    params.set("adults", String(adults));
    if (childrenWithBed) params.set("cwb", String(childrenWithBed));
    if (childrenWithoutBed) params.set("cnb", String(childrenWithoutBed));
    if (infants) params.set("infants", String(infants));
    params.set("rooms", String(rooms));
    if (singleRooms) params.set("singleRooms", String(singleRooms));
    if (joiningAtDestination) params.set("mode", joiningMode);
    if (travelInsurance) params.set("insurance", "1");
    if (visaFees) params.set("visa", "1");
    if (spendPreset !== "COMFORT") params.set("spend", spendPreset);
    if (couponCode) params.set("coupon", couponCode);
    if (amountDuePercentNow === 100) params.set("dueNow", "100");
    router.replace(`?${params.toString()}`, { scroll: false });

    return () => {
      clearTimeout(debounce);
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, departureId, city, adults, childrenWithBed, childrenWithoutBed, infants, rooms, singleRooms, joiningMode, travelInsurance, visaFees, spendPreset, couponCode]);

  async function saveQuote() {
    const res = await fetch("/api/calculations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tourId, departureId, input: { city, adults, childrenWithBed, childrenWithoutBed, infants, rooms, singleRooms }, output }),
    });
    if (res.status === 401) {
      setSaveMsg("Log in to save this quote to your account.");
      return;
    }
    const data = await res.json();
    setSaveMsg(data.ok ? "Saved to your account under Saved calculations." : "Could not save. Please try again.");
  }

  async function saveToGroup() {
    if (!groupId) return;
    const res = await fetch(`/api/groups/${groupId}/estimate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestBody),
    });
    setSaveMsg(res.ok ? "Saved — everyone in the group sees this estimate now." : "Could not save to group.");
  }

  function shareOnWhatsApp() {
    const lines = [
      tourTitle ? `Trip: ${tourTitle}` : "My trip cost",
      output ? `Total: ${formatRupees(output.grandTotal)} for ${output.totalTravellers} ${output.totalTravellers === 1 ? "traveller" : "travellers"} (taxes included)` : "",
      output?.paymentSchedule && !output.paymentSchedule.fullPaymentRequired ? `Book with ${formatRupees(output.paymentSchedule.bookingAmount)} (${BOOKING_AMOUNT_PERCENT}%)` : "",
      window.location.href,
    ].filter(Boolean);
    window.open(`https://wa.me/?text=${encodeURIComponent(lines.join("\n"))}`, "_blank", "noopener,noreferrer");
  }

  async function downloadPdf() {
    const res = await fetch("/api/pricing/calculate/pdf", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tourId, ...requestBody }),
    });
    if (!res.ok) {
      setSaveMsg("Could not create the PDF. Please try again.");
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `trip-cost-${tourSlug ?? tourId}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const tourHref = tourSlug ? `/tours/${tourSlug}?departureId=${encodeURIComponent(departureId)}&city=${encodeURIComponent(city)}` : null;
  const selectClass = "mt-1 min-h-11 w-full rounded-lg border border-border bg-background px-3";
  const actionClass = "inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-sm font-semibold press-feedback hover:border-accent hover:text-accent";

  return (
    <div className={compact ? "space-y-4" : "grid grid-cols-1 gap-8 lg:grid-cols-2"}>
      <div className="space-y-5 rounded-2xl border border-border bg-surface p-5">
        <label className="block text-sm font-medium">
          Departure Date
          <select value={departureId} onChange={(e) => setDepartureId(e.target.value)} className={selectClass}>
            {departures.map((d) => (
              <option key={d.id} value={d.id}>{formatDateIST(d.startDate)} ({d.seatsLeft} seats left)</option>
            ))}
          </select>
        </label>

        <label className="block text-sm font-medium">
          Departure City
          <select value={city} onChange={(e) => setCity(e.target.value)} className={selectClass}>
            {DEPARTURE_CITIES.map((c) => (
              <option key={c} value={c}>{DEPARTURE_CITY_LABELS[c]}</option>
            ))}
          </select>
        </label>

        {joiningAtDestination && (
          <label className="block text-sm font-medium">
            How Will You Get There?
            <select value={joiningMode} onChange={(e) => setJoiningMode(e.target.value)} className={selectClass}>
              {TRAVEL_MODES.map((m) => (
                <option key={m} value={m}>{MODE_LABELS[m] ?? m}</option>
              ))}
            </select>
          </label>
        )}

        <fieldset>
          <legend className="mb-2 text-sm font-medium">Travellers & Rooms</legend>
          <div className="divide-y divide-border rounded-xl border border-border">
            <Stepper label="Adults" hint="12+ years" value={adults} min={1} max={30} onChange={setAdults} />
            <Stepper label="Children With Bed" hint="5–11 years" value={childrenWithBed} min={0} max={20} onChange={setChildrenWithBed} />
            <Stepper label="Children Without Bed" hint="5–11 years" value={childrenWithoutBed} min={0} max={20} onChange={setChildrenWithoutBed} />
            <Stepper label="Infants" hint="Under 2" value={infants} min={0} max={10} onChange={setInfants} />
            <Stepper label="Rooms" value={rooms} min={1} max={15} onChange={(v) => { setRooms(v); setSingleRooms((s) => Math.min(s, v)); }} />
            <Stepper label="Single-Occupancy Rooms" hint="One person in a room" value={singleRooms} min={0} max={rooms} onChange={setSingleRooms} />
          </div>
        </fieldset>

        <fieldset className="space-y-2 text-sm">
          <legend className="mb-1 font-medium">Add-Ons</legend>
          <label className="flex min-h-11 items-center gap-3">
            <input type="checkbox" checked={travelInsurance} onChange={(e) => setTravelInsurance(e.target.checked)} className="h-5 w-5 accent-[var(--accent)]" />
            Travel insurance
          </label>
          {isInternational && (
            <label className="flex min-h-11 items-center gap-3">
              <input type="checkbox" checked={visaFees} onChange={(e) => setVisaFees(e.target.checked)} className="h-5 w-5 accent-[var(--accent)]" />
              Visa fees
            </label>
          )}
        </fieldset>

        <label className="block text-sm font-medium">
          Spending Style
          <span className="block text-xs font-normal text-foreground-muted">Your own food, shopping and extras on the trip (not paid to us)</span>
          <select value={spendPreset} onChange={(e) => setSpendPreset(e.target.value as typeof spendPreset)} className={selectClass}>
            {SPEND_PRESETS.map((p) => (
              <option key={p} value={p}>{SPEND_LABELS[p] ?? p}</option>
            ))}
          </select>
        </label>

        <label className="block text-sm font-medium">
          Coupon Code
          <input value={couponCode} onChange={(e) => setCouponCode(e.target.value.toUpperCase())} placeholder="Optional" className={selectClass} />
          {output?.coupon && couponCode.trim() && output.coupon.code === couponCode.trim().toUpperCase() && (
            <span role="status" className={`mt-1 block text-xs font-medium ${output.coupon.applied ? "text-success" : "text-danger"}`}>
              {output.coupon.applied ? `${output.coupon.code} applied` : output.coupon.reason}
            </span>
          )}
        </label>

        <div className="flex flex-wrap gap-2 pt-1">
          <button type="button" onClick={saveQuote} className={actionClass}>
            <Bookmark size={16} aria-hidden="true" /> Save Quote
          </button>
          {groupId && (
            <button type="button" onClick={saveToGroup} className={`${actionClass} border-accent text-accent`}>Save to Group</button>
          )}
          <button type="button" onClick={shareOnWhatsApp} className={actionClass}>
            <MessageCircle size={16} aria-hidden="true" /> Share on WhatsApp
          </button>
          <button type="button" onClick={downloadPdf} className={actionClass}>
            <Download size={16} aria-hidden="true" /> Download PDF
          </button>
        </div>
        {saveMsg && <p className="text-sm text-foreground-muted" role="status">{saveMsg}</p>}
      </div>

      <div className="rounded-2xl border border-border bg-surface p-5 lg:sticky lg:top-24 lg:self-start">
        <h2 className="sr-only">Your trip cost</h2>
        {loading && !output && (
          <div className="space-y-2" aria-busy="true" aria-label="Calculating">
            <div className="skeleton h-5 w-2/3" />
            <div className="skeleton h-5 w-1/2" />
            <div className="skeleton h-5 w-5/6" />
            <div className="skeleton h-8 w-full" />
          </div>
        )}
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        {output && (
          <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"} aria-busy={loading}>
            <div className="mb-3">
              <GroupSavingBar groupDiscount={output.groupDiscount} />
            </div>
            <PriceBreakdown output={output} />
          </div>
        )}
        {!loading && !output && !error && <p className="text-sm text-foreground-muted">Choose a departure to see your trip cost.</p>}
        {tourHref && (
          <Link href={tourHref} className="group mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-accent">
            View full tour details
            <ArrowRight size={16} aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1" />
          </Link>
        )}
      </div>
    </div>
  );
}

function Stepper({
  label,
  hint,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  hint?: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}) {
  const btn =
    "flex h-11 w-11 items-center justify-center rounded-full border border-border text-foreground transition-colors hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-border disabled:hover:text-foreground";
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-2">
      <div>
        <p className="text-sm font-medium">{label}</p>
        {hint && <p className="text-xs text-foreground-muted">{hint}</p>}
      </div>
      <div className="flex items-center gap-3" role="group" aria-label={label}>
        <button type="button" className={btn} onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label={`Fewer ${label.toLowerCase()}`}>
          <Minus size={16} aria-hidden="true" />
        </button>
        <span className="w-6 text-center text-base font-semibold tabular-nums" aria-live="polite">{value}</span>
        <button type="button" className={btn} onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label={`More ${label.toLowerCase()}`}>
          <Plus size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { formatRupees, formatDateIST } from "@/lib/pricing/format";
import { BOOKING_AMOUNT_PERCENT, bookingAmount } from "@/lib/pricing/constants";
import CompareCheckbox from "./CompareCheckbox";
import { useLocale } from "@/lib/i18n/LocaleContext";
import TiltImage from "./motion/TiltImage";
import TourImage from "./TourImage";
import StickerBadge from "./StickerBadge";

export interface DepartureOption {
  id: string;
  startDate: Date;
  seatsLeft: number;
}

interface TourCardProps {
  tourId: string;
  slug: string;
  title: string;
  heroImage: string;
  durationDays: number;
  durationNights: number;
  cheapestPricePerPerson: number | null; // paise
  nextDates: Date[];
  seatsLeft?: number;
  /** When a tour has multiple upcoming low-seat departures, render them as
   * selectable date chips on one card instead of one card per departure. */
  departureOptions?: DepartureOption[];
}

export default function TourCard({
  tourId,
  slug,
  title,
  heroImage,
  durationDays,
  durationNights,
  cheapestPricePerPerson,
  nextDates,
  seatsLeft,
  departureOptions,
}: TourCardProps) {
  const { t } = useLocale();
  const bookFrom = cheapestPricePerPerson ? bookingAmount(cheapestPricePerPerson) : null;
  const [selectedDeparture, setSelectedDeparture] = useState(0);
  const activeSeatsLeft = departureOptions ? departureOptions[selectedDeparture]?.seatsLeft : seatsLeft;

  return (
    <article className="group card-hover flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-[var(--shadow-soft)] hover:border-accent/40">
      <Link href={`/tours/${slug}`} className="relative block overflow-hidden">
        <TiltImage className="relative overflow-hidden">
          <TourImage src={heroImage} alt={`${title}, ${durationDays}-day tour`} />
        </TiltImage>
        {activeSeatsLeft !== undefined && activeSeatsLeft <= 8 && (
          <div className="soft-pulse absolute left-3 top-3 z-10">
            <StickerBadge tone="danger">Only {activeSeatsLeft} left</StickerBadge>
          </div>
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-5">
        {/* Always two lines tall (clamped), so titles that wrap and titles
            that don't leave every card's price and button on the same line. */}
        <Link
          href={`/tours/${slug}`}
          title={title}
          className="font-display line-clamp-2 min-h-[2lh] text-xl font-semibold leading-snug transition-colors group-hover:text-accent"
        >
          {title}
        </Link>
        <p className="text-sm text-foreground-muted">{durationDays} days · {durationNights} nights</p>

        {departureOptions && departureOptions.length > 1 ? (
          <div className="flex min-h-[4.25rem] flex-wrap content-start gap-1.5" role="radiogroup" aria-label="Departure date">
            {departureOptions.slice(0, 4).map((d, i) => (
              <button
                key={d.id}
                type="button"
                role="radio"
                aria-checked={selectedDeparture === i}
                onClick={(e) => {
                  e.preventDefault();
                  setSelectedDeparture(i);
                }}
                className={`min-h-8 rounded-md border px-2 text-xs font-medium transition-colors ${
                  selectedDeparture === i
                    ? "border-accent bg-accent-soft text-accent-strong"
                    : "border-border text-foreground-muted hover:border-accent"
                }`}
              >
                {formatDateIST(d.startDate)}
              </button>
            ))}
          </div>
        ) : (
          nextDates.length > 0 && (
            <p className="line-clamp-2 min-h-[2lh] text-xs leading-relaxed text-foreground-muted">
              {t("card.nextDates")}: {nextDates.slice(0, 3).map((d) => formatDateIST(d)).join(", ")}
            </p>
          )
        )}

        <div className="mt-auto border-t border-border pt-3">
          {cheapestPricePerPerson ? (
            <>
              <p className="font-display text-2xl font-semibold">{formatRupees(cheapestPricePerPerson)} <span className="font-sans text-xs font-normal text-foreground-muted">{t("price.perPerson")}</span></p>
              {bookFrom && (
                <p className="text-xs text-foreground-muted">
                  {t("price.bookFrom")} {formatRupees(bookFrom)} per person ({BOOKING_AMOUNT_PERCENT}%)
                </p>
              )}
            </>
          ) : (
            <p className="text-sm text-foreground-muted">{t("card.noDepartures")}</p>
          )}
        </div>
        <Link
          href={`/tours/${slug}${departureOptions ? `?departureId=${departureOptions[selectedDeparture].id}` : ""}`}
          className="mt-2 flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-accent/30 bg-accent-soft px-4 text-center text-sm font-semibold text-accent-strong press-feedback transition-colors group-hover:border-accent group-hover:bg-accent group-hover:text-white"
        >
          {t("card.viewDetails")}
          <ArrowRight size={16} aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1" />
        </Link>
        <CompareCheckbox tourId={tourId} />
      </div>
    </article>
  );
}

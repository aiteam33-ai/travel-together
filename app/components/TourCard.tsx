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
  /** Extra query for the tour link, e.g. "?city=PUNE". */
  linkQuery?: string;
  /** Heading level for the title: 3 under a section h2 (default), 2 directly under the page h1. */
  headingLevel?: 2 | 3;
  /** `sizes` for the photo, e.g. "288px" in fixed-width carousels. */
  imageSizes?: string;
  /** Load the photo with high priority (the first card on a results page). */
  imagePriority?: boolean;
  /** Wait to request the photo until the card is near the screen. */
  deferImage?: boolean;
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
  linkQuery = "",
  headingLevel = 3,
  imageSizes,
  imagePriority = false,
  deferImage = false,
}: TourCardProps) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const { t } = useLocale();
  const bookFrom = cheapestPricePerPerson ? bookingAmount(cheapestPricePerPerson) : null;
  const [selectedDeparture, setSelectedDeparture] = useState(0);
  const activeSeatsLeft = departureOptions ? departureOptions[selectedDeparture]?.seatsLeft : seatsLeft;

  // One link per card: the title. Its ::after stretches over the whole card,
  // so the photo and "View details" are clickable too without being extra
  // links; date chips and Compare sit above it (relative z-10).
  const query = new URLSearchParams(linkQuery.replace(/^\?/, ""));
  if (departureOptions) query.set("departureId", departureOptions[selectedDeparture].id);
  const href = `/tours/${slug}${query.toString() ? `?${query.toString()}` : ""}`;

  return (
    <article className="tour-card group card-hover relative flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-surface shadow-[var(--shadow-soft)] has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-accent-strong has-[a:focus-visible]:ring-offset-2">
      <div className="relative overflow-hidden">
        <TiltImage className="relative overflow-hidden">
          <TourImage
            src={heroImage}
            alt={`${title}, ${durationDays}-day tour`}
            aspect="fill"
            containerClassName="aspect-[4/5] md:aspect-[4/3]"
            priority={imagePriority}
            deferUntilNear={deferImage && !imagePriority}
            {...(imageSizes ? { sizes: imageSizes } : {})}
          />
        </TiltImage>
        {/* Gradient so the glass price pill reads on any photo. */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/75 via-ink/10 to-transparent" aria-hidden="true" />
        {cheapestPricePerPerson && (
          <p className="glass-price absolute bottom-3 left-3 z-10 rounded-full px-3.5 py-1.5 text-white">
            <span className="font-display text-xl font-extrabold">{formatRupees(cheapestPricePerPerson)}</span>{" "}
            <span className="text-xs font-medium text-white/85">{t("price.perPerson")}</span>
          </p>
        )}
        {activeSeatsLeft !== undefined && activeSeatsLeft <= 8 && (
          <div className="soft-pulse absolute left-3 top-3 z-10">
            <StickerBadge tone="danger">Only {activeSeatsLeft} left</StickerBadge>
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        {/* Always two lines tall (clamped), so titles that wrap and titles
            that don't leave every card's price and button on the same line. */}
        <Heading className="font-display line-clamp-2 min-h-[2lh] text-xl font-extrabold leading-snug">
          <Link
            href={href}
            title={title}
            className="transition-colors after:absolute after:inset-0 after:content-[''] focus-visible:outline-none group-hover:text-accent"
          >
            {title}
          </Link>
        </Heading>
        <p className="text-sm text-foreground-muted">{durationDays} days · {durationNights} nights</p>

        {departureOptions && departureOptions.length > 1 ? (
          <div className="relative z-10 flex min-h-[4.25rem] flex-wrap content-start gap-1.5" role="radiogroup" aria-label="Departure date">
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
        <span
          aria-hidden="true"
          className="mt-2 flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-accent/30 bg-accent-soft px-4 text-center text-sm font-semibold text-accent-strong transition-colors group-hover:border-accent group-hover:bg-accent group-hover:text-white"
        >
          {t("card.viewDetails")}
          <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-1" />
        </span>
        <div className="relative z-10">
          <CompareCheckbox tourId={tourId} />
        </div>
      </div>
    </article>
  );
}

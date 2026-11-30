"use client";

import { formatDateIST, formatRupees } from "@/lib/pricing/format";
import { BALANCE_DUE_DAYS_BEFORE_DEPARTURE } from "@/lib/pricing/constants";
import RollingNumber from "./RollingNumber";
import type { LineItem, PricingEngineOutput } from "@/lib/pricing/types";

function Lines({ items }: { items: LineItem[] }) {
  return (
    <>
      {items.map((l, i) => (
        <li key={i} className="flex justify-between gap-4">
          <span>
            {l.label}
            {l.isEstimate && <span className="ml-1 text-xs text-foreground-muted">(estimate)</span>}
          </span>
          <span className={`shrink-0 tabular-nums ${l.amount < 0 ? "text-success" : ""}`}>
            {l.amount < 0 ? `− ${formatRupees(-l.amount)}` : formatRupees(l.amount)}
          </span>
        </li>
      ))}
    </>
  );
}

export default function PriceBreakdown({ output }: { output: PricingEngineOutput }) {
  // Older saved snapshots (bookings made before the payment schedule existed)
  // don't have it; fall back to their due-now / due-later split.
  const schedule = output.paymentSchedule;

  return (
    <div className="space-y-5 text-sm">
      <div>
        <h3 className="mb-2 font-semibold">Paid to us</h3>
        <ul className="space-y-1.5">
          <Lines items={output.paidToUs} />
          <li className="flex justify-between border-t border-border pt-1.5 font-semibold">
            <span>Subtotal</span>
            <span className="tabular-nums">{formatRupees(output.paidToUsSubtotal)}</span>
          </li>
        </ul>
      </div>

      <div>
        <h3 className="mb-2 font-semibold">Taxes</h3>
        <ul className="space-y-1.5">
          <Lines items={output.taxes} />
        </ul>
      </div>

      <div className="rounded-xl bg-accent-soft p-4">
        <div className="flex items-baseline justify-between gap-4">
          <span className="font-semibold">Total (taxes included)</span>
          <span className="total-figure font-display text-2xl font-extrabold">
            <RollingNumber value={output.grandTotal} />
          </span>
        </div>
        <p className="mt-1 text-xs text-foreground-muted">
          {formatRupees(output.costPerPerson)} per person · {formatRupees(output.costPerDay)} per day
        </p>
      </div>

      {schedule ? (
        <div className="overflow-hidden rounded-xl border border-border">
          {schedule.fullPaymentRequired ? (
            <div className="p-4">
              <div className="flex justify-between gap-4 font-semibold">
                <span>Full amount, due now</span>
                <span className="tabular-nums">{formatRupees(schedule.bookingAmount)}</span>
              </div>
              <p className="mt-1 text-xs text-foreground-muted">
                This departure is less than {BALANCE_DUE_DAYS_BEFORE_DEPARTURE} days away, so the whole amount is paid at booking.
              </p>
            </div>
          ) : (
            <>
              <div className="flex justify-between gap-4 p-4">
                <div>
                  <p className="font-semibold">Booking amount ({schedule.bookingPercent}%)</p>
                  <p className="text-xs text-foreground-muted">Pay now to confirm your seats</p>
                </div>
                <span className="font-semibold tabular-nums">{formatRupees(schedule.bookingAmount)}</span>
              </div>
              <div className="flex justify-between gap-4 border-t border-dashed border-border p-4">
                <div>
                  <p className="font-semibold">Balance</p>
                  <p className="text-xs text-foreground-muted">
                    {schedule.balanceDueDate ? `Due by ${formatDateIST(schedule.balanceDueDate)}` : "Due before departure"}
                  </p>
                </div>
                <span className="font-semibold tabular-nums">{formatRupees(schedule.balance)}</span>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="flex justify-between rounded-xl border border-border p-4">
          <div>
            <p className="font-semibold">Due now</p>
            <p className="tabular-nums">{formatRupees(output.amountDueNow)}</p>
          </div>
          <div className="text-right">
            <p className="font-semibold">Due later</p>
            <p className="tabular-nums">{formatRupees(output.amountDueLater)}</p>
          </div>
        </div>
      )}

      <div>
        <h3 className="mb-2 font-semibold">Your own spending (estimate)</h3>
        <ul className="space-y-1.5">
          <Lines items={output.ownSpending} />
        </ul>
        <p className="mt-1 text-xs text-foreground-muted">
          Not paid to us — your own food, shopping and extras, kept out of the total above.
        </p>
      </div>

      {output.foreignCurrencyEquivalent && (
        <p className="text-xs text-foreground-muted">
          ≈ {output.foreignCurrencyEquivalent.code} {output.foreignCurrencyEquivalent.amount.toLocaleString()} at the configured reference rate (estimate only).
        </p>
      )}
    </div>
  );
}

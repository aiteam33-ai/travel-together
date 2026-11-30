"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatDateIST, formatRupees } from "@/lib/pricing/format";
import { bookingAmount } from "@/lib/pricing/constants";
import SeatHoldBar from "./SeatHoldBar";

interface RazorpaySuccess {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}
interface RazorpayCheckout {
  open(): void;
  on(event: "payment.failed", cb: (r: { error?: { description?: string } }) => void): void;
}
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayCheckout;
  }
}

// Razorpay's Checkout script is loaded only when someone presses Pay.
function loadRazorpayCheckout(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Couldn't load the payment window. Check your connection and try again."));
    document.body.appendChild(script);
  });
}

export default function PaymentPanel({
  bookingId,
  amountDue,
  amountPaid,
  status,
  holdExpiresAt,
  fullPaymentRequired = false,
  balanceDueDate = null,
  razorpayEnabled = false,
}: {
  bookingId: string;
  amountDue: number;
  amountPaid: number;
  status: string;
  holdExpiresAt: string | null;
  /** Departure is inside the balance-due window: only the full amount can be paid. */
  fullPaymentRequired?: boolean;
  balanceDueDate?: string | null;
  /** Razorpay keys are set: pay through Razorpay Checkout instead of the demo gateway. */
  razorpayEnabled?: boolean;
}) {
  const router = useRouter();
  const [method, setMethod] = useState<"UPI" | "CARD" | "NETBANKING">("UPI");
  const [payFull, setPayFull] = useState(false);
  const [simulate, setSimulate] = useState<"RANDOM" | "SUCCESS" | "FAILED" | "PENDING">("SUCCESS");
  const [paying, setPaying] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);
  const [reholding, setReholding] = useState(false);
  const [currentHoldExpiresAt, setCurrentHoldExpiresAt] = useState(holdExpiresAt);

  async function reholdSeats() {
    setReholding(true);
    const res = await fetch(`/api/bookings/${bookingId}/rehold`, { method: "POST" });
    const data = await res.json();
    setReholding(false);
    if (res.ok) {
      setCurrentHoldExpiresAt(data.holdExpiresAt);
      setExpired(false);
    }
  }

  const remainingDue = amountDue - amountPaid;
  const bookingDue = bookingAmount(amountDue) - amountPaid;
  const payingFull = payFull || fullPaymentRequired || bookingDue <= 0;
  const amountToPay = payingFull ? remainingDue : bookingDue;

  function paid() {
    router.push(`/checkout/${bookingId}/confirmation`);
    router.refresh();
  }

  async function payWithRazorpay() {
    setResult(null);
    setPaying(true);
    try {
      await loadRazorpayCheckout();
      const res = await fetch(`/api/bookings/${bookingId}/razorpay/order`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ choice: payingFull ? "FULL" : "BOOKING" }),
      });
      const order = await res.json();
      if (!res.ok) throw new Error(order.error ?? "Couldn't start the payment.");

      const checkout = new window.Razorpay!({
        key: order.keyId,
        order_id: order.orderId,
        amount: order.amount,
        currency: order.currency,
        name: "Parikrama Holidays",
        description: order.description,
        prefill: order.prefill,
        theme: { color: "#5b21b6" },
        modal: { ondismiss: () => setPaying(false) },
        handler: async (r: RazorpaySuccess) => {
          const v = await fetch(`/api/bookings/${bookingId}/razorpay/verify`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(r),
          });
          const data = await v.json();
          setPaying(false);
          if (v.ok) paid();
          else setResult(data.error ?? "We couldn't confirm the payment.");
        },
      });
      checkout.on("payment.failed", (r: { error?: { description?: string } }) => {
        setResult(r.error?.description ? `Payment failed: ${r.error.description}` : "Payment failed. Please try again.");
      });
      checkout.open();
    } catch (e) {
      setPaying(false);
      setResult(e instanceof Error ? e.message : "Couldn't start the payment.");
    }
  }

  async function payDemo() {
    setPaying(true);
    const res = await fetch(`/api/bookings/${bookingId}/pay`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ method, choice: payingFull ? "FULL" : "BOOKING", simulate }),
    });
    const data = await res.json();
    setPaying(false);
    if (!res.ok) {
      setResult(data.error ?? "Payment failed.");
      return;
    }
    if (data.result === "SUCCESS") paid();
    else setResult(data.result);
  }

  return (
    <div className="space-y-4 rounded-xl border border-border bg-surface p-4">
      {currentHoldExpiresAt && status === "HELD" && (
        <SeatHoldBar holdExpiresAt={currentHoldExpiresAt} onExpired={() => setExpired(true)} />
      )}

      {expired && (
        <div className="rounded-md bg-danger-soft p-3 text-sm">
          <p className="font-semibold text-danger">Your seat hold expired before payment completed.</p>
          <p className="mt-1 text-foreground-muted">Everything you entered is still here — hold your seats again to continue.</p>
          <button
            type="button"
            onClick={reholdSeats}
            disabled={reholding}
            className="mt-2 min-h-11 rounded-md bg-accent px-4 text-sm font-semibold text-white press-feedback disabled:opacity-60"
          >
            {reholding ? "Holding seats…" : "Hold seats again"}
          </button>
        </div>
      )}

      <div>
        <p className="font-semibold">Amount due: {formatRupees(amountDue)}</p>
        {amountPaid > 0 && <p className="text-sm text-foreground-muted">Already paid: {formatRupees(amountPaid)}</p>}
      </div>

      {fullPaymentRequired ? (
        <p className="rounded-md bg-accent-soft p-3 text-sm">
          This departure is close, so the full amount of <strong>{formatRupees(remainingDue)}</strong> is due now.
        </p>
      ) : bookingDue > 0 ? (
        <fieldset className="space-y-1 text-sm">
          <legend className="font-medium">Pay</legend>
          <label className="flex min-h-11 items-center gap-2">
            <input type="radio" name="payAmount" checked={!payFull} onChange={() => setPayFull(false)} />
            <span>
              Booking amount ({formatRupees(bookingDue)})
              {balanceDueDate && (
                <span className="block text-xs text-foreground-muted">
                  Balance {formatRupees(remainingDue - bookingDue)} due by {formatDateIST(balanceDueDate)}
                </span>
              )}
            </span>
          </label>
          <label className="flex min-h-11 items-center gap-2">
            <input type="radio" name="payAmount" checked={payFull} onChange={() => setPayFull(true)} />
            Full amount ({formatRupees(remainingDue)})
          </label>
        </fieldset>
      ) : null}

      {razorpayEnabled ? (
        <p className="text-sm text-foreground-muted">
          You&apos;ll pay securely through Razorpay — UPI, cards and net banking. We never see your card or bank details.
        </p>
      ) : (
      <>
        <p className="rounded-md bg-marigold-soft p-3 text-sm">
          <strong>Demo mode:</strong> online payments aren&apos;t switched on yet, so no real money is taken.
        </p>
      <fieldset className="space-y-1 text-sm">
        <legend className="font-medium">Payment method</legend>
        {(["UPI", "CARD", "NETBANKING"] as const).map((m) => (
          <label key={m} className="flex items-center gap-2">
            <input type="radio" name="method" checked={method === m} onChange={() => setMethod(m)} />
            {m}
          </label>
        ))}
      </fieldset>

      <label className="block text-sm font-medium">
        Mock gateway outcome (demo only)
        <select value={simulate} onChange={(e) => setSimulate(e.target.value as any)} className="mt-1 w-full rounded-md border border-border bg-background px-2 py-1.5">
          <option value="SUCCESS">Simulate success</option>
          <option value="FAILED">Simulate failure</option>
          <option value="PENDING">Simulate pending</option>
          <option value="RANDOM">Random</option>
        </select>
      </label>
      </>
      )}

      <button
        type="button"
        onClick={razorpayEnabled ? payWithRazorpay : payDemo}
        disabled={paying || expired}
        className="w-full rounded-md bg-accent py-2.5 font-semibold text-white hover:bg-accent-strong disabled:opacity-60"
      >
        {paying ? "Processing…" : `Pay ${formatRupees(amountToPay)}`}
      </button>

      {result && result !== "SUCCESS" && (
        <p role="alert" className="text-sm text-danger">
          {result === "FAILED" ? "Payment failed. Please try again." : result === "PENDING" ? "Payment is pending confirmation." : result}
        </p>
      )}
    </div>
  );
}

// Razorpay (https://razorpay.com/docs/api/) over its REST API — no SDK needed.
// Keys come only from the environment: RAZORPAY_KEY_ID (public, sent to the
// browser to open Checkout) and RAZORPAY_KEY_SECRET (server only).
import { createHmac, timingSafeEqual } from "node:crypto";

const API = "https://api.razorpay.com/v1";

export function razorpayConfigured(): boolean {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

export function razorpayKeyId(): string {
  const id = process.env.RAZORPAY_KEY_ID;
  if (!id) throw new Error("RAZORPAY_KEY_ID is not set");
  return id;
}

function secret(): string {
  const s = process.env.RAZORPAY_KEY_SECRET;
  if (!s) throw new Error("RAZORPAY_KEY_SECRET is not set");
  return s;
}

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const auth = Buffer.from(`${razorpayKeyId()}:${secret()}`).toString("base64");
  const res = await fetch(API + path, {
    ...init,
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json", ...(init.headers ?? {}) },
    cache: "no-store",
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: { description?: string } };
  if (!res.ok) throw new Error(`Razorpay ${path} failed (${res.status}): ${data.error?.description ?? "unknown error"}`);
  return data;
}

export interface RazorpayOrder {
  id: string;
  amount: number;
  currency: string;
  receipt: string;
  status: string;
}

export interface RazorpayPayment {
  id: string;
  order_id: string;
  amount: number;
  currency: string;
  status: "created" | "authorized" | "captured" | "refunded" | "failed";
  method: string;
}

/** Creates an order for `amount` paise. Razorpay Checkout can only collect exactly this amount. */
export function createOrder(amount: number, receipt: string, notes: Record<string, string>): Promise<RazorpayOrder> {
  return call<RazorpayOrder>("/orders", {
    method: "POST",
    body: JSON.stringify({ amount, currency: "INR", receipt: receipt.slice(0, 40), notes }),
  });
}

export function fetchPayment(paymentId: string): Promise<RazorpayPayment> {
  return call<RazorpayPayment>(`/payments/${encodeURIComponent(paymentId)}`);
}

/** Captures an authorised payment (only needed if auto-capture is off on the account). */
export function capturePayment(paymentId: string, amount: number): Promise<RazorpayPayment> {
  return call<RazorpayPayment>(`/payments/${encodeURIComponent(paymentId)}/capture`, {
    method: "POST",
    body: JSON.stringify({ amount, currency: "INR" }),
  });
}

function safeEqualHex(expectedHex: string, givenHex: string): boolean {
  const a = Buffer.from(expectedHex, "utf8");
  const b = Buffer.from(givenHex, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Checks the signature Razorpay Checkout returns after a payment:
 * HMAC-SHA256(order_id + "|" + payment_id, key_secret), hex.
 * https://razorpay.com/docs/payments/server-integration/nodejs/integration-steps/#verify-payment-signature
 */
export function verifyCheckoutSignature(orderId: string, paymentId: string, signature: string, keySecret: string = secret()): boolean {
  const expected = createHmac("sha256", keySecret).update(`${orderId}|${paymentId}`).digest("hex");
  return safeEqualHex(expected, signature);
}

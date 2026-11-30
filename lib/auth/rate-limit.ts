// Fixed-window rate limiting stored in Postgres (RateEvent rows), so it
// needs no extra service. `decide` is the pure rule; `hit` records + checks.
import { prisma } from "../db/client";

export interface RateDecision {
  ok: boolean;
  /** Seconds until the oldest counted event leaves the window (0 when ok). */
  retryAfterSec: number;
}

export function decide(timestampsInWindow: Date[], limit: number, windowMs: number, now: Date): RateDecision {
  if (timestampsInWindow.length < limit) return { ok: true, retryAfterSec: 0 };
  const oldest = Math.min(...timestampsInWindow.map((d) => d.getTime()));
  return { ok: false, retryAfterSec: Math.max(1, Math.ceil((oldest + windowMs - now.getTime()) / 1000)) };
}

/** Checks every key; if all are under their limit, records one event per key. */
export async function hit(keys: string[], limit: number, windowMs: number): Promise<RateDecision> {
  const now = new Date();
  const since = new Date(now.getTime() - windowMs);
  let worst: RateDecision = { ok: true, retryAfterSec: 0 };
  for (const key of keys) {
    const rows = await prisma.rateEvent.findMany({ where: { key, createdAt: { gte: since } }, select: { createdAt: true } });
    const d = decide(rows.map((r) => r.createdAt), limit, windowMs, now);
    if (!d.ok && d.retryAfterSec > worst.retryAfterSec) worst = d;
  }
  if (worst.ok) await prisma.rateEvent.createMany({ data: keys.map((key) => ({ key })) });
  return worst;
}

export function waitMessage(retryAfterSec: number): string {
  const min = Math.ceil(retryAfterSec / 60);
  return min <= 1 ? "Too many tries. Please try again in a minute." : `Too many tries. Please try again in ${min} minutes.`;
}

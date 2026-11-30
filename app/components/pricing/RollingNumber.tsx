"use client";

import { useEffect, useRef, useState } from "react";
import { formatRupees } from "@/lib/pricing/format";
import { usePrefersReducedMotion } from "@/lib/motion/reduced-motion";

const DURATION_MS = 900;
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * Counts from the previous displayed value to `value` over ~0.9s, always
 * landing exactly on the real engine figure even after rapid changes (a new
 * value cancels the roll in progress and continues from where it was).
 * Screen readers only ever hear the final figure — the rolling digits are
 * aria-hidden and a visually-hidden span holds the settled value.
 */
export default function RollingNumber({ value, className }: { value: number; className?: string }) {
  const [display, setDisplay] = useState(value);
  const shown = useRef(value);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    if (reduced || shown.current === value) {
      shown.current = value;
      setDisplay(value);
      return;
    }
    const from = shown.current;
    const start = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const t = Math.min(1, (now - start) / DURATION_MS);
      const v = t === 1 ? value : Math.round(from + (value - from) * easeOut(t));
      shown.current = v;
      setDisplay(v);
      if (t < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [value, reduced]);

  return (
    <span className={className}>
      <span aria-hidden="true">{formatRupees(display)}</span>
      <span className="sr-only">{formatRupees(value)}</span>
    </span>
  );
}

"use client";

import { useEffect, useRef } from "react";

/**
 * Six one-digit boxes for a login code. Autofocuses, moves on as you type,
 * Backspace goes back, and pasting (or the phone's SMS autofill, via
 * autocomplete="one-time-code") fills every box at once.
 */
export default function CodeInput({
  value,
  onChange,
  onComplete,
  disabled,
  label = "6-digit code",
}: {
  value: string;
  onChange: (v: string) => void;
  onComplete?: (v: string) => void;
  disabled?: boolean;
  label?: string;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  useEffect(() => {
    refs.current[0]?.focus();
  }, []);

  function setAt(i: number, digits: string) {
    const chars = value.padEnd(6, " ").split("");
    let j = i;
    for (const d of digits) {
      if (j > 5) break;
      chars[j++] = d;
    }
    const next = chars.join("").replace(/\s+$/, "").replace(/ /g, "");
    onChange(next.slice(0, 6));
    refs.current[Math.min(j, 5)]?.focus();
    if (next.length === 6 && !next.includes(" ")) onComplete?.(next);
  }

  return (
    <div role="group" aria-label={label} className="flex justify-between gap-2">
      {Array.from({ length: 6 }, (_, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          aria-label={`Digit ${i + 1}`}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          pattern="[0-9]*"
          maxLength={6}
          disabled={disabled}
          value={value[i] ?? ""}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, "");
            if (digits) setAt(i, digits);
          }}
          onPaste={(e) => {
            const digits = e.clipboardData.getData("text").replace(/\D/g, "");
            if (digits) {
              e.preventDefault();
              setAt(0, digits.slice(0, 6));
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace") {
              e.preventDefault();
              const chars = value.split("");
              if (chars[i]) {
                chars.splice(i, 1);
                onChange(chars.join(""));
              } else if (i > 0) {
                chars.splice(i - 1, 1);
                onChange(chars.join(""));
                refs.current[i - 1]?.focus();
              }
            } else if (e.key === "ArrowLeft" && i > 0) refs.current[i - 1]?.focus();
            else if (e.key === "ArrowRight" && i < 5) refs.current[i + 1]?.focus();
          }}
          className="h-14 w-full min-w-0 rounded-2xl border border-border bg-background text-center text-2xl font-bold tabular-nums focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
        />
      ))}
    </div>
  );
}

/** "Resend code" with a countdown. */
export function ResendButton({ seconds, onResend, busy }: { seconds: number; onResend: () => void; busy?: boolean }) {
  return (
    <button type="button" disabled={seconds > 0 || busy} onClick={onResend} className="text-sm font-semibold text-accent underline-offset-2 hover:underline disabled:text-foreground-muted disabled:no-underline">
      {seconds > 0 ? `Resend code in ${seconds}s` : "Resend code"}
    </button>
  );
}

/** Rough strength hint for the password rules (8+ chars, a letter and a number). */
export function PasswordHint({ password }: { password: string }) {
  if (!password) return <p className="text-xs text-foreground-muted">At least 8 characters, with a letter and a number.</p>;
  const checks = [password.length >= 8, /[A-Za-z]/.test(password), /\d/.test(password), password.length >= 12, /[^A-Za-z0-9]/.test(password)];
  const score = checks.filter(Boolean).length;
  const meetsRules = checks[0] && checks[1] && checks[2];
  const label = !meetsRules ? "Too weak" : score >= 5 ? "Strong" : score >= 4 ? "Good" : "OK";
  return (
    <div className="space-y-1" aria-live="polite">
      <div className="flex gap-1" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full ${i < (meetsRules ? score - 1 : 0) ? "bg-accent" : "bg-border"}`} />
        ))}
      </div>
      <p className={`text-xs ${meetsRules ? "text-success" : "text-foreground-muted"}`}>
        {label}
        {!meetsRules && ": at least 8 characters, with a letter and a number."}
      </p>
    </div>
  );
}

export async function postJson(url: string, body: unknown): Promise<{ ok: boolean; data: Record<string, unknown> }> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { ok: res.ok, data };
}

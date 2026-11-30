"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "./AuthContext";
import { usePrefersReducedMotion } from "@/lib/motion/reduced-motion";

type Step = "identifier" | "otp" | "name";

const RESEND_SECONDS = 30;

export default function LoginModal({ onClose, onSuccess }: { onClose: () => void; onSuccess?: () => void }) {
  const { refresh } = useAuth();
  const router = useRouter();

  // Pages gated behind login (e.g. /socials) redirect logged-out visitors away
  // server-side. If one of those pages was visited or prefetched before this
  // login, Next.js's client-side router cache can still hold that "redirect,
  // not logged in" response. router.refresh() busts that cache so the very
  // next navigation re-renders from the server with the new session instead
  // of replaying the stale redirect and silently bouncing back to the
  // homepage right after a successful login.
  function syncAfterLogin() {
    router.refresh();
  }
  const [step, setStep] = useState<Step>("identifier");
  const [mode, setMode] = useState<"phone" | "email">("phone");
  const [identifier, setIdentifier] = useState("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(0);
  const [isNewUser, setIsNewUser] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const t = setInterval(() => setResendIn((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, []);

  // Only offer the login methods that can actually deliver a code right now
  // (a channel without a configured SMS/email provider is hidden in production).
  const [channels, setChannels] = useState<{ sms: boolean; email: boolean } | null>(null);
  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/channels")
      .then((r) => r.json())
      .then((c: { sms: boolean; email: boolean }) => {
        if (cancelled) return;
        setChannels(c);
        if (!c.sms && c.email) setMode("email");
      })
      .catch(() => {
        if (!cancelled) setChannels({ sms: true, email: true });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  function normalizedIdentifier() {
    if (mode === "phone") {
      const digits = identifier.replace(/\D/g, "");
      return digits.startsWith("91") ? `+${digits}` : `+91${digits}`;
    }
    return identifier.trim();
  }

  async function sendOtp() {
    setError(null);
    const idf = normalizedIdentifier();
    if (mode === "phone" && !/^\+91[6-9]\d{9}$/.test(idf)) {
      setError("Enter a valid 10-digit Indian mobile number.");
      return;
    }
    if (mode === "email" && !/^\S+@\S+\.\S+$/.test(idf)) {
      setError("Enter a valid email address.");
      return;
    }
    const res = await fetch("/api/auth/request-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier: idf, channel: mode === "phone" ? "SMS" : "EMAIL" }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      setError(data?.error ?? "Could not send OTP. Please try again.");
      return;
    }
    setIdentifier(idf);
    setStep("otp");
    setResendIn(RESEND_SECONDS);
  }

  async function verify() {
    setError(null);
    const res = await fetch("/api/auth/verify-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier, code, isEmail: mode === "email" }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Could not verify code.");
      return;
    }
    if (data.isNewUser) {
      setIsNewUser(true);
      setStep("name");
    } else {
      await refresh();
      syncAfterLogin();
      onClose();
      onSuccess?.();
    }
  }

  // How to sign in: email + password (default, always available), a one-time
  // code (only when SMS/email delivery is configured), or as a guest.
  const [method, setMethod] = useState<"password" | "otp" | "guest">("password");
  const [pwMode, setPwMode] = useState<"login" | "signup">("login");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const noChannels = !!channels && !channels.sms && !channels.email;

  async function submitPassword(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(pwMode === "login" ? "/api/auth/login" : "/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pwMode === "login" ? { identifier, password } : { name, email: identifier, password, consent }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "Something went wrong. Please try again.");
        return;
      }
      setPassword("");
      await refresh();
      syncAfterLogin();
      onClose();
      onSuccess?.();
    } finally {
      setBusy(false);
    }
  }

  async function continueAsGuest() {
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/auth/guest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "Something went wrong. Please try again.");
        return;
      }
      await refresh();
      syncAfterLogin();
      onClose();
      onSuccess?.();
    } finally {
      setBusy(false);
    }
  }

  async function saveName() {
    const res = await fetch("/api/auth/update-name", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (res.ok) {
      await refresh();
      syncAfterLogin();
      onClose();
      onSuccess?.();
    }
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="login-title"
        className="anim-pop-in w-full max-w-md rounded-xl bg-surface p-6 shadow-xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 id="login-title" className="font-heading text-lg font-bold">
            {step === "identifier" && method === "password" && (pwMode === "login" ? "Welcome back" : "Create your account")}
            {step === "identifier" && method === "guest" && "Let's get you started"}
            {step === "identifier" && method === "otp" && "Log in with a one-time code"}
            {step === "otp" && "Enter the OTP"}
            {step === "name" && "Welcome! What's your name?"}
          </h2>
          <button type="button" onClick={onClose} aria-label="Close" className="text-2xl leading-none">
            ×
          </button>
        </div>

        {error && (
          <p role="alert" className="mb-3 rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}

        {step === "identifier" && method === "password" && (
          <form onSubmit={submitPassword} className="space-y-3" noValidate>
            <div className="grid grid-cols-2 gap-1 rounded-full bg-background p-1 text-sm font-semibold" role="tablist" aria-label="Log in or sign up">
              {(["login", "signup"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={pwMode === m}
                  onClick={() => {
                    setPwMode(m);
                    setError(null);
                  }}
                  className={`min-h-10 rounded-full ${pwMode === m ? "bg-accent text-white shadow-sm" : "text-foreground-muted"}`}
                >
                  {m === "login" ? "Log in" : "Sign up"}
                </button>
              ))}
            </div>
            {pwMode === "signup" && (
              <label className="block text-sm font-medium">
                Your name
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  placeholder="e.g. Priya Sharma"
                  className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2"
                />
              </label>
            )}
            <label className="block text-sm font-medium">
              {pwMode === "login" ? "Email or mobile number" : "Email address"}
              <input
                type={pwMode === "login" ? "text" : "email"}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                autoComplete="email"
                placeholder="you@email.com"
                className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2"
              />
            </label>
            <label className="block text-sm font-medium">
              Password
              <span className="relative mt-1 block">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={pwMode === "login" ? "current-password" : "new-password"}
                  className="w-full rounded-md border border-border bg-background py-2 pl-3 pr-16"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-1 top-1/2 min-h-9 -translate-y-1/2 rounded-full px-3 text-xs font-semibold text-accent"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </span>
            </label>
            {pwMode === "signup" && (
              <>
                <p className="text-xs text-foreground-muted">At least 8 characters, with a letter and a number.</p>
                <label className="flex items-start gap-2 text-xs">
                  <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent)]" />
                  <span>
                    I agree to the{" "}
                    <a href="/policies/privacy" target="_blank" className="font-semibold text-accent underline">privacy policy</a>.
                  </span>
                </label>
              </>
            )}
            {pwMode === "login" && (
              <a href="/login" className="block text-right text-xs font-semibold text-accent hover:underline">
                Forgot password?
              </a>
            )}
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-md bg-accent py-2.5 font-semibold text-white hover:bg-accent-strong disabled:opacity-60"
            >
              {busy ? "One moment…" : pwMode === "login" ? "Log in" : "Create account"}
            </button>
            <div className="flex items-center gap-3 text-xs text-foreground-muted">
              <span className="h-px flex-1 bg-border" />
              or
              <span className="h-px flex-1 bg-border" />
            </div>
            <div className="flex flex-col gap-2">
              {channels && !noChannels && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
                  }}
                  className="w-full rounded-md border border-border py-2 text-sm font-semibold hover:border-accent hover:text-accent"
                >
                  Use a one-time code instead
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setMethod("guest");
                  setError(null);
                }}
                className="w-full rounded-md border border-border py-2 text-sm font-semibold hover:border-accent hover:text-accent"
              >
                Continue as guest
              </button>
            </div>
          </form>
        )}

        {step === "identifier" && method === "guest" && (
          <div className="space-y-3">
            <p className="text-sm text-foreground-muted">
              Just tell us your name and you&apos;re in — plan with My Socials, save trips and manage bookings.
            </p>
            <label className="block text-sm font-medium">
              Your name
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") continueAsGuest();
                }}
                autoFocus
                autoComplete="name"
                placeholder="e.g. Priya Sharma"
                className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2"
              />
            </label>
            <button
              type="button"
              onClick={continueAsGuest}
              disabled={busy}
              className="w-full rounded-md bg-accent py-2 font-semibold text-white hover:bg-accent-strong disabled:opacity-60"
            >
              {busy ? "Getting things ready…" : "Continue"}
            </button>
            <p className="text-xs text-foreground-muted">
              Your account stays signed in on this device. Logging out ends it.
            </p>
            <button type="button" onClick={() => setMethod("password")} className="text-sm underline">
              Log in with email and password instead
            </button>
          </div>
        )}

        {step === "identifier" && method === "otp" && channels && !noChannels && (
          <div className="space-y-3">
            {channels.sms && channels.email && (
              <div className="flex gap-2 text-sm">
                <button
                  type="button"
                  onClick={() => setMode("phone")}
                  className={`rounded-md px-3 py-1 ${mode === "phone" ? "bg-accent text-white" : "border border-border"}`}
                >
                  Mobile + OTP
                </button>
                <button
                  type="button"
                  onClick={() => setMode("email")}
                  className={`rounded-md px-3 py-1 ${mode === "email" ? "bg-accent text-white" : "border border-border"}`}
                >
                  Email + OTP
                </button>
              </div>
            )}
            <label className="block text-sm font-medium">
              {mode === "phone" ? "Mobile number" : "Email address"}
              <input
                type={mode === "phone" ? "tel" : "email"}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={mode === "phone" ? "10-digit mobile number" : "you@email.com"}
                className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2"
              />
            </label>
            <button type="button" onClick={sendOtp} className="w-full rounded-md bg-accent py-2 font-semibold text-white hover:bg-accent-strong">
              Send OTP
            </button>
            <div className="flex items-center gap-3 text-xs text-foreground-muted">
              <span className="h-px flex-1 bg-border" />
              or
              <span className="h-px flex-1 bg-border" />
            </div>
            <button
              type="button"
              onClick={() => {
                setMethod("password");
                setIdentifier("");
              }}
              className="w-full rounded-md border border-border py-2 text-sm font-semibold hover:border-accent hover:text-accent"
            >
              Use email and password instead
            </button>
          </div>
        )}

        {step === "otp" && (
          <div className="space-y-3">
            <p className="text-sm text-foreground-muted">
              We sent a 6-digit code to <strong>{identifier}</strong>. It&apos;s valid for 5 minutes
              {mode === "email" ? " — check your spam folder if it isn't in your inbox." : "."}
            </p>
            <label className="block text-sm font-medium">
              Enter OTP
              <input
                inputMode="numeric"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 tracking-[0.5em]"
              />
            </label>
            <button type="button" onClick={verify} className="w-full rounded-md bg-accent py-2 font-semibold text-white hover:bg-accent-strong">
              Verify & continue
            </button>
            <div className="flex items-center justify-between text-sm">
              <button type="button" onClick={() => setStep("identifier")} className="underline">
                Change number
              </button>
              <button
                type="button"
                disabled={resendIn > 0}
                onClick={sendOtp}
                className="underline disabled:text-foreground-muted disabled:no-underline"
              >
                {resendIn > 0 ? `Resend in ${resendIn}s` : "Resend OTP"}
              </button>
            </div>
          </div>
        )}

        {step === "name" && (
          <div className="space-y-3">
            <label className="block text-sm font-medium">
              Your name
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2"
              />
            </label>
            <button type="button" onClick={saveName} className="w-full rounded-md bg-accent py-2 font-semibold text-white hover:bg-accent-strong">
              Continue
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

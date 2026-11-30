"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "../components/auth/AuthContext";
import CodeInput, { PasswordHint, ResendButton, postJson } from "../components/auth/CodeInput";
import { safeNextPath } from "../components/auth/openLogin";

type Tab = "phone" | "email";
type Mode = "code" | "password" | "forgot";
type Step = "enter" | "code" | "name";

const TAB_KEY = "loginTab";
const RESEND_SECONDS = 30;

const inputClass = "mt-1 w-full rounded-2xl border border-border bg-background px-4 py-3 text-base focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30";
const primaryClass = "w-full min-h-12 rounded-full bg-accent font-semibold text-white hover:bg-accent-strong disabled:opacity-60";

export default function LoginPanel() {
  const { refresh } = useAuth();
  const [tab, setTab] = useState<Tab>("phone");
  const [mode, setMode] = useState<Mode>("code");
  const [step, setStep] = useState<Step>("enter");
  const [raw, setRaw] = useState("");
  const [identifier, setIdentifier] = useState(""); // normalised, from the server
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [consent, setConsent] = useState(false);
  const [needConsent, setNeedConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(TAB_KEY);
      // Browser storage only exists after mount, so this can't be the initial state (it would mismatch the server HTML).
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved === "phone" || saved === "email") setTab(saved);
    } catch {}
  }, []);
  // With no SMS/email provider switched on, open on password log-in instead of a code that can't be sent.
  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/channels")
      .then((r) => r.json())
      .then((c: { sms: boolean; email: boolean }) => {
        if (cancelled) return;
        if (!c.sms && !c.email) setMode((m) => (m === "code" ? "password" : m));
        else if (!c.sms && c.email) setTab("email");
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);
  useEffect(() => {
    const t = setInterval(() => setResendIn((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, []);

  const channel = tab === "phone" ? "SMS" : "EMAIL";

  function chooseTab(t: Tab) {
    setTab(t);
    setRaw("");
    setError(null);
    try {
      localStorage.setItem(TAB_KEY, t);
    } catch {}
  }
  function reset(toMode: Mode = mode) {
    setMode(toMode);
    setStep("enter");
    setCode("");
    setPassword("");
    setError(null);
    setInfo(null);
  }
  async function done() {
    await refresh();
    const next = safeNextPath(new URLSearchParams(window.location.search).get("next"));
    window.location.assign(next ?? "/account");
  }

  function validate(): boolean {
    if (tab === "phone" && !/^[6-9]\d{9}$/.test(raw.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, ""))) {
      setError("Enter a valid 10-digit Indian mobile number.");
      return false;
    }
    if (tab === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw.trim())) {
      setError("Enter a valid email address.");
      return false;
    }
    return true;
  }

  async function sendCode(e?: React.FormEvent) {
    e?.preventDefault();
    setError(null);
    if (!validate()) return;
    setBusy(true);
    const { ok, data } = await postJson("/api/auth/request-otp", { identifier: raw, channel, purpose: mode === "forgot" ? "RESET_PASSWORD" : "LOGIN" });
    setBusy(false);
    if (!ok) return setError(String(data.error ?? "Couldn't send the code. Please try again."));
    setIdentifier(String(data.identifier ?? raw));
    setCode("");
    setStep("code");
    setResendIn(RESEND_SECONDS);
    setInfo(mode === "forgot" ? "If an account uses this, we've sent it a code." : null);
  }

  async function verify(c = code) {
    if (c.length !== 6 || busy) return;
    setError(null);
    setBusy(true);
    const { ok, data } = await postJson("/api/auth/verify-otp", { identifier, code: c, channel, consent });
    setBusy(false);
    if (!ok) {
      if (data.consentRequired) setNeedConsent(true);
      return setError(String(data.error ?? "Couldn't check the code."));
    }
    if (data.needsName) setStep("name");
    else await done();
  }

  async function saveName(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) return setError("Enter your name (at least 2 letters).");
    setBusy(true);
    await postJson("/api/auth/update-name", { name: name.trim() });
    setBusy(false);
    await done();
  }

  async function passwordLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!validate()) return;
    setBusy(true);
    const { ok, data } = await postJson("/api/auth/login", { identifier: raw, password });
    setBusy(false);
    if (!ok) return setError(String(data.error ?? "Email or password is incorrect."));
    await done();
  }

  async function resetPassword(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const { ok, data } = await postJson("/api/auth/password/reset", { identifier, channel, code, password });
    setBusy(false);
    if (!ok) return setError(String(data.error ?? "Couldn't reset your password."));
    await done();
  }

  const title =
    step === "name" ? "Welcome! What's your name?" : mode === "forgot" ? "Reset your password" : mode === "password" ? "Log in with password" : "Log in or sign up";

  return (
    <div className="rounded-3xl border border-border bg-surface p-6 shadow-[var(--shadow-soft)] md:p-8">
      <h1 className="font-display text-3xl font-extrabold">{title}</h1>
      <p className="mt-1 text-sm text-foreground-muted">
        {step === "name" ? "So your group knows who's who." : mode === "code" ? "We'll send you a 6-digit code. New here? This creates your account." : "Use your phone number or email."}
      </p>

      {step !== "name" && step === "enter" && (
        <div className="mt-5 grid grid-cols-2 gap-1 rounded-full bg-background p-1 text-sm font-semibold" role="tablist" aria-label="Phone or email">
          {(["phone", "email"] as const).map((t) => (
            <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => chooseTab(t)} className={`min-h-11 rounded-full ${tab === t ? "bg-accent text-white shadow-sm" : "text-foreground-muted"}`}>
              {t === "phone" ? "Phone" : "Email"}
            </button>
          ))}
        </div>
      )}

      {error && (
        <p role="alert" className="mt-4 rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}
      {info && !error && (
        <p role="status" className="mt-4 rounded-2xl bg-accent-soft px-4 py-3 text-sm">
          {info}
        </p>
      )}

      {step === "enter" && (
        <form onSubmit={mode === "password" ? passwordLogin : sendCode} className="mt-5 space-y-4" noValidate>
          <label className="block text-sm font-medium">
            {tab === "phone" ? "Mobile number" : "Email address"}
            {tab === "phone" ? (
              <span className="mt-1 flex items-center overflow-hidden rounded-2xl border border-border bg-background focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/30">
                <span className="select-none border-r border-border px-4 py-3 text-base text-foreground-muted">+91</span>
                <input
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  maxLength={14}
                  value={raw}
                  onChange={(e) => setRaw(e.target.value.replace(/[^\d\s]/g, ""))}
                  placeholder="98765 43210"
                  className="w-full bg-transparent px-4 py-3 text-base focus:outline-none"
                />
              </span>
            ) : (
              <input type="email" autoComplete="email" value={raw} onChange={(e) => setRaw(e.target.value)} placeholder="you@email.com" className={inputClass} />
            )}
          </label>

          {mode === "password" && (
            <label className="block text-sm font-medium">
              Password
              <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
            </label>
          )}

          {mode === "code" && (
            <label className={`flex items-start gap-3 rounded-2xl p-2 text-sm ${needConsent ? "bg-accent-soft" : ""}`}>
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--accent)]" />
              <span>
                New here? I agree to the{" "}
                <Link href="/policies/privacy" className="font-semibold text-accent underline" target="_blank">
                  privacy policy
                </Link>{" "}
                and to Parikrama Holidays using my phone/email to run my account and bookings.
              </span>
            </label>
          )}

          <button type="submit" disabled={busy} className={primaryClass}>
            {busy ? "One moment…" : mode === "password" ? "Log in" : "Send code"}
          </button>

          <div className="flex flex-wrap justify-between gap-2 text-sm">
            {mode === "code" ? (
              <button type="button" onClick={() => reset("password")} className="font-semibold text-accent hover:underline">
                Log in with password instead
              </button>
            ) : (
              <button type="button" onClick={() => reset("code")} className="font-semibold text-accent hover:underline">
                Log in with a code instead
              </button>
            )}
            {mode !== "forgot" && (
              <button type="button" onClick={() => reset("forgot")} className="text-foreground-muted hover:underline">
                Forgot password?
              </button>
            )}
          </div>
        </form>
      )}

      {step === "code" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (mode === "forgot") resetPassword(e);
            else verify();
          }}
          className="mt-5 space-y-4"
          noValidate
        >
          <p className="text-sm">
            Enter the code we sent to <strong>{identifier}</strong>. It&apos;s valid for 10 minutes
            {tab === "email" ? ". Check spam if you can't see it." : "."}
          </p>
          <CodeInput value={code} onChange={setCode} onComplete={mode === "forgot" ? undefined : (c) => verify(c)} disabled={busy} />

          {mode === "forgot" && (
            <label className="block text-sm font-medium">
              New password
              <input type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
              <span className="mt-2 block">
                <PasswordHint password={password} />
              </span>
            </label>
          )}

          {needConsent && mode === "code" && (
            <label className="flex items-start gap-3 rounded-2xl bg-accent-soft p-2 text-sm">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--accent)]" />
              <span>
                I agree to the{" "}
                <Link href="/policies/privacy" className="font-semibold text-accent underline" target="_blank">
                  privacy policy
                </Link>
                .
              </span>
            </label>
          )}

          <button type="submit" disabled={busy || code.length !== 6} className={primaryClass}>
            {busy ? "Checking…" : mode === "forgot" ? "Set new password" : "Verify & continue"}
          </button>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <button type="button" onClick={() => reset()} className="hover:underline">
              Change {tab === "phone" ? "number" : "email"}
            </button>
            <ResendButton seconds={resendIn} onResend={() => sendCode()} busy={busy} />
          </div>
          {mode === "code" && (
            <button type="button" onClick={() => reset("password")} className="text-sm font-semibold text-accent hover:underline">
              Log in with password instead
            </button>
          )}
        </form>
      )}

      {step === "name" && (
        <form onSubmit={saveName} className="mt-5 space-y-4">
          <label className="block text-sm font-medium">
            Your name
            <input autoFocus autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Priya Sharma" className={inputClass} />
          </label>
          <button type="submit" disabled={busy} className={primaryClass}>
            Continue
          </button>
        </form>
      )}
    </div>
  );
}

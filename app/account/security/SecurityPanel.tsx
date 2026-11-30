"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import CodeInput, { PasswordHint, ResendButton, postJson } from "@/app/components/auth/CodeInput";
import { formatDateIST } from "@/lib/pricing/format";

const inputClass = "mt-1 w-full rounded-2xl border border-border bg-background px-4 py-3 text-base focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30";
const btn = "min-h-11 rounded-full bg-accent px-5 text-sm font-semibold text-white hover:bg-accent-strong disabled:opacity-60";
const btnGhost = "min-h-11 rounded-full border border-border px-5 text-sm font-semibold hover:border-accent hover:text-accent";

function useCountdown() {
  const [s, setS] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setS((v) => (v > 0 ? v - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, []);
  return [s, setS] as const;
}

function Msg({ error, ok }: { error: string | null; ok: string | null }) {
  if (error) return <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-2 text-sm text-danger">{error}</p>;
  if (ok) return <p role="status" className="rounded-2xl bg-success-soft px-4 py-2 text-sm text-success">{ok}</p>;
  return null;
}

/** Add (or replace) a phone/email, proven with a code. */
function AddIdentifier({ channel, current, enabled }: { channel: "SMS" | "EMAIL"; current: string | null; enabled: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [raw, setRaw] = useState("");
  const [id, setId] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendIn, setResendIn] = useCountdown();
  const label = channel === "SMS" ? "phone number" : "email";

  async function send() {
    setError(null);
    setBusy(true);
    const { ok, data } = await postJson("/api/auth/request-otp", { identifier: raw, channel, purpose: "ADD_IDENTIFIER" });
    setBusy(false);
    if (!ok) return setError(String(data.error));
    setId(String(data.identifier));
    setSent(true);
    setResendIn(30);
  }
  async function confirm(c = code) {
    if (c.length !== 6) return;
    setError(null);
    setBusy(true);
    const { ok, data } = await postJson("/api/auth/identifier/add", { identifier: id, channel, code: c });
    setBusy(false);
    if (!ok) return setError(String(data.error));
    router.refresh();
    setOpen(false);
  }

  if (!enabled) return <p className="text-xs text-foreground-muted">Codes by {channel === "SMS" ? "SMS" : "email"} aren&apos;t switched on yet.</p>;
  if (!open) {
    return (
      <button type="button" className={btnGhost} onClick={() => setOpen(true)}>
        {current ? `Change ${label}` : `Add ${label}`}
      </button>
    );
  }
  return (
    <div className="space-y-3 rounded-2xl bg-background p-4">
      <Msg error={error} ok={null} />
      {!sent ? (
        <>
          <label className="block text-sm font-medium">
            New {label}
            <input
              type={channel === "SMS" ? "tel" : "email"}
              inputMode={channel === "SMS" ? "numeric" : "email"}
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              placeholder={channel === "SMS" ? "10-digit mobile number" : "you@email.com"}
              className={inputClass}
            />
          </label>
          <div className="flex gap-2">
            <button type="button" className={btn} disabled={busy} onClick={send}>Send code</button>
            <button type="button" className={btnGhost} onClick={() => setOpen(false)}>Cancel</button>
          </div>
        </>
      ) : (
        <>
          <p className="text-sm">Enter the code sent to <strong>{id}</strong>.</p>
          <CodeInput value={code} onChange={setCode} onComplete={(c) => confirm(c)} disabled={busy} />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button type="button" className={btn} disabled={busy || code.length !== 6} onClick={() => confirm()}>Verify</button>
            <ResendButton seconds={resendIn} onResend={send} busy={busy} />
          </div>
        </>
      )}
    </div>
  );
}

function PasswordSection({ hasPassword, updatedAt, contacts }: { hasPassword: boolean; updatedAt: string | null; contacts: { id: string; channel: "SMS" | "EMAIL" }[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [useCode, setUseCode] = useState(false);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [codeTo, setCodeTo] = useState<{ id: string; channel: "SMS" | "EMAIL" } | undefined>(contacts[0]);
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [resendIn, setResendIn] = useCountdown();

  async function sendCode() {
    if (!codeTo) return;
    setError(null);
    setBusy(true);
    const r = await postJson("/api/auth/request-otp", { identifier: codeTo.id, channel: codeTo.channel, purpose: "CHANGE_PASSWORD" });
    setBusy(false);
    if (!r.ok) return setError(String(r.data.error));
    setSent(true);
    setResendIn(30);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setOk(null);
    if (next !== confirmPw) return setError("The two new passwords don't match.");
    setBusy(true);
    const r = !hasPassword
      ? await postJson("/api/auth/password/set", { password: next })
      : useCode
        ? await postJson("/api/auth/password/change", { newPassword: next, code, identifier: codeTo?.id })
        : await postJson("/api/auth/password/change", { newPassword: next, currentPassword: current });
    setBusy(false);
    if (!r.ok) return setError(String(r.data.error));
    setOk(hasPassword ? "Password changed. Your other devices were signed out." : "Password set. You can now log in with it.");
    setOpen(false);
    setCurrent("");
    setNext("");
    setConfirmPw("");
    setCode("");
    router.refresh();
  }

  return (
    <section className="space-y-3 rounded-3xl border border-border bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold">Password</h2>
          <p className="text-sm text-foreground-muted">
            {hasPassword ? `Set${updatedAt ? `, last changed ${formatDateIST(updatedAt)}` : ""}.` : "Not set. You log in with a code."}
          </p>
        </div>
        {!open && (
          <button type="button" className={btnGhost} onClick={() => setOpen(true)}>
            {hasPassword ? "Change password" : "Set a password"}
          </button>
        )}
      </div>
      <Msg error={error} ok={ok} />
      {open && (
        <form onSubmit={submit} className="space-y-3" noValidate>
          {hasPassword && !useCode && (
            <label className="block text-sm font-medium">
              Current password
              <input type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} className={inputClass} />
            </label>
          )}
          {hasPassword && contacts.length > 0 && (
            <button type="button" className="text-sm font-semibold text-accent hover:underline" onClick={() => { setUseCode(!useCode); setSent(false); setCode(""); }}>
              {useCode ? "Use my current password instead" : "Forgot it? Use a code instead"}
            </button>
          )}
          {hasPassword && useCode && (
            <div className="space-y-3 rounded-2xl bg-background p-4">
              {contacts.length > 1 && (
                <select className={inputClass} value={codeTo?.id} onChange={(e) => setCodeTo(contacts.find((c) => c.id === e.target.value))}>
                  {contacts.map((c) => <option key={c.id} value={c.id}>{c.id}</option>)}
                </select>
              )}
              {!sent ? (
                <button type="button" className={btn} disabled={busy} onClick={sendCode}>Send code to {codeTo?.id}</button>
              ) : (
                <>
                  <CodeInput value={code} onChange={setCode} disabled={busy} />
                  <ResendButton seconds={resendIn} onResend={sendCode} busy={busy} />
                </>
              )}
            </div>
          )}
          <label className="block text-sm font-medium">
            New password
            <input type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} className={inputClass} />
          </label>
          <PasswordHint password={next} />
          <label className="block text-sm font-medium">
            Confirm new password
            <input type="password" autoComplete="new-password" value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} className={inputClass} />
          </label>
          <div className="flex gap-2">
            <button type="submit" className={btn} disabled={busy}>{busy ? "Saving…" : hasPassword ? "Change password" : "Set password"}</button>
            <button type="button" className={btnGhost} onClick={() => { setOpen(false); setError(null); }}>Cancel</button>
          </div>
        </form>
      )}
    </section>
  );
}

export default function SecurityPanel(props: {
  email: string | null;
  phone: string | null;
  emailVerified: boolean;
  phoneVerified: boolean;
  hasPassword: boolean;
  passwordUpdatedAt: string | null;
  channels: { sms: boolean; email: boolean };
}) {
  const contacts = [
    ...(props.email ? [{ id: props.email, channel: "EMAIL" as const }] : []),
    ...(props.phone ? [{ id: props.phone, channel: "SMS" as const }] : []),
  ].filter((c) => (c.channel === "SMS" ? props.channels.sms : props.channels.email));

  const rows = [
    { label: "Phone", value: props.phone, verified: props.phoneVerified, channel: "SMS" as const, enabled: props.channels.sms },
    { label: "Email", value: props.email, verified: props.emailVerified, channel: "EMAIL" as const, enabled: props.channels.email },
  ];
  return (
    <>
      <section className="space-y-4 rounded-3xl border border-border bg-surface p-5">
        <div>
          <h2 className="font-semibold">Ways to log in</h2>
          <p className="text-sm text-foreground-muted">Add both, and either one opens this same account.</p>
        </div>
        {rows.map((r) => (
          <div key={r.label} className="space-y-2 border-t border-border pt-4 first:border-t-0 first:pt-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium">{r.label}</p>
                <p className="text-sm text-foreground-muted">
                  {r.value ?? "Not added"}
                  {r.value && (
                    <span className={`ml-2 rounded-full px-2 py-0.5 text-xs font-semibold ${r.verified ? "bg-success-soft text-success" : "bg-marigold-soft text-marigold-ink"}`}>
                      {r.verified ? "Verified" : "Not verified"}
                    </span>
                  )}
                </p>
              </div>
            </div>
            <AddIdentifier channel={r.channel} current={r.value} enabled={r.enabled} />
          </div>
        ))}
      </section>
      <PasswordSection hasPassword={props.hasPassword} updatedAt={props.passwordUpdatedAt} contacts={contacts} />
    </>
  );
}

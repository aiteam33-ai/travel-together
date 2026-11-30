import { describe, expect, it } from "vitest";
import { checkCode, generateCode, hashCode, MAX_ATTEMPTS, normalizeIdentifier, sameHash } from "./otp";
import { decide, waitMessage } from "./rate-limit";
import { maskIdentifier } from "./audit";
import { otpEmailContent } from "../messaging/providers";

describe("login codes", () => {
  it("are always 6 digits", () => {
    for (let i = 0; i < 500; i++) expect(generateCode()).toMatch(/^\d{6}$/);
  });

  it("are stored as a keyed hash bound to identifier and purpose", () => {
    const h = hashCode("+919876543210", "LOGIN", "123456", "s1");
    expect(h).not.toContain("123456");
    expect(h).toMatch(/^[0-9a-f]{64}$/);
    expect(hashCode("+919876543210", "LOGIN", "123456", "s1")).toBe(h);
    expect(hashCode("+919876543210", "LOGIN", "123456", "s2")).not.toBe(h); // different secret
    expect(hashCode("+919876543211", "LOGIN", "123456", "s1")).not.toBe(h); // different person
    expect(hashCode("+919876543210", "RESET_PASSWORD", "123456", "s1")).not.toBe(h); // different purpose
  });

  it("compare in constant time without throwing on length mismatch", () => {
    expect(sameHash("abc", "abc")).toBe(true);
    expect(sameHash("abc", "abd")).toBe(false);
    expect(sameHash("abc", "abcd")).toBe(false);
  });

  const now = new Date("2026-12-01T10:00:00Z");
  const good = hashCode("a@b.co", "LOGIN", "111111", "s");
  const row = (o: Partial<{ codeHash: string; expiresAt: Date; attempts: number; consumed: boolean }> = {}) => ({
    codeHash: good,
    expiresAt: new Date(now.getTime() + 60_000),
    attempts: 0,
    consumed: false,
    ...o,
  });

  it("accept the right code once", () => {
    expect(checkCode(row(), good, now)).toEqual({ ok: true });
    expect(checkCode(row({ consumed: true }), good, now)).toEqual({ ok: false, reason: "none" });
    expect(checkCode(null, good, now)).toEqual({ ok: false, reason: "none" });
  });
  it("expire", () => {
    expect(checkCode(row({ expiresAt: new Date(now.getTime() - 1) }), good, now)).toEqual({ ok: false, reason: "expired" });
  });
  it("count wrong tries and lock after the limit", () => {
    const wrong = hashCode("a@b.co", "LOGIN", "222222", "s");
    expect(checkCode(row(), wrong, now)).toEqual({ ok: false, reason: "wrong", remaining: MAX_ATTEMPTS - 1 });
    expect(checkCode(row({ attempts: MAX_ATTEMPTS }), good, now)).toEqual({ ok: false, reason: "attempts" });
  });
});

describe("identifiers", () => {
  it("accept only 10-digit Indian mobiles starting 6-9", () => {
    expect(normalizeIdentifier("SMS", "98765 43210")).toBe("+919876543210");
    expect(normalizeIdentifier("SMS", "+91 98765-43210")).toBe("+919876543210");
    expect(normalizeIdentifier("SMS", "5876543210")).toBeNull();
    expect(normalizeIdentifier("SMS", "98765")).toBeNull();
  });
  it("lower-case emails and reject bad ones", () => {
    expect(normalizeIdentifier("EMAIL", " Priya@Gmail.COM ")).toBe("priya@gmail.com");
    expect(normalizeIdentifier("EMAIL", "nope")).toBeNull();
  });
  it("are masked in the audit log", () => {
    expect(maskIdentifier("+919876543210")).toBe("+91******3210");
    expect(maskIdentifier("priya@gmail.com")).toBe("pr***@gmail.com");
  });
});

describe("rate limiting", () => {
  const now = new Date("2026-12-01T10:10:00Z");
  const win = 10 * 60 * 1000;
  it("allows up to the limit", () => {
    expect(decide([], 3, win, now).ok).toBe(true);
    expect(decide([new Date("2026-12-01T10:05:00Z"), new Date("2026-12-01T10:06:00Z")], 3, win, now).ok).toBe(true);
  });
  it("blocks at the limit and says when to retry", () => {
    const d = decide([new Date("2026-12-01T10:02:00Z"), new Date("2026-12-01T10:05:00Z"), new Date("2026-12-01T10:06:00Z")], 3, win, now);
    expect(d).toEqual({ ok: false, retryAfterSec: 120 }); // oldest (10:02) leaves the window at 10:12
    expect(waitMessage(120)).toBe("Too many tries. Please try again in 2 minutes.");
    expect(waitMessage(30)).toBe("Too many tries. Please try again in a minute.");
  });
});

describe("login code email", () => {
  it("has the code in the subject, a plain-text part and the 10-minute note", () => {
    const m = otpEmailContent("482913", 10);
    expect(m.subject).toBe("Your Parikrama Holidays login code: 482913");
    expect(m.text).toContain("482913");
    expect(m.text).toContain("valid for 10 minutes");
    expect(m.text).toMatch(/Didn't request this/);
    expect(m.html).toContain("482913");
  });
});

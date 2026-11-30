import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { prisma } from "../db/client";
import { emailConfigured, isProduction, sendOtpEmail, sendOtpSms, smsConfigured } from "../messaging/providers";
import { hit, waitMessage } from "./rate-limit";
import { logAuthEvent } from "./audit";

export const OTP_TTL_MINUTES = 10;
export const MAX_ATTEMPTS = 5;
const TEN_MIN = 10 * 60 * 1000;
export const SENDS_PER_10_MIN = 3;
export const VERIFIES_PER_10_MIN = 10;

export type OtpPurpose = "LOGIN" | "RESET_PASSWORD" | "ADD_IDENTIFIER" | "CHANGE_PASSWORD";
export type OtpChannel = "SMS" | "EMAIL";

/** Cryptographically random 6-digit code. */
export function generateCode(): string {
  return randomInt(100000, 1000000).toString();
}

function otpSecret(): string {
  // OTP_SECRET should be set in production; DATABASE_URL is a server-only
  // fallback so codes are never hashed without a secret.
  return process.env.OTP_SECRET || process.env.DATABASE_URL || "dev-only-otp-secret";
}

/** HMAC-SHA256 of the code, bound to who it was for and what it's for. Only this is stored. */
export function hashCode(identifier: string, purpose: OtpPurpose, code: string, secret: string = otpSecret()): string {
  return createHmac("sha256", secret).update(`${purpose}:${identifier}:${code}`).digest("hex");
}

export function sameHash(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export type CodeCheck = { ok: true } | { ok: false; reason: "none" | "expired" | "attempts" | "wrong"; remaining?: number };

/** Pure rule for one stored code (used by verifyOtp and the tests). */
export function checkCode(
  row: { codeHash: string; expiresAt: Date; attempts: number; consumed: boolean } | null,
  givenHash: string,
  now: Date,
): CodeCheck {
  if (!row || row.consumed) return { ok: false, reason: "none" };
  if (row.expiresAt < now) return { ok: false, reason: "expired" };
  if (row.attempts >= MAX_ATTEMPTS) return { ok: false, reason: "attempts" };
  if (!sameHash(row.codeHash, givenHash)) return { ok: false, reason: "wrong", remaining: MAX_ATTEMPTS - (row.attempts + 1) };
  return { ok: true };
}

export function channelConfigured(channel: OtpChannel): boolean {
  return channel === "SMS" ? smsConfigured() : emailConfigured();
}

/** Which channels can deliver a code right now (locally, unconfigured ones print to the console). */
export function availableOtpChannels() {
  return { sms: smsConfigured() || !isProduction, email: emailConfigured() || !isProduction };
}

export type SendResult = { sent: true } | { sent: false; reason: string; status: number };

/**
 * Sends a code. Rate limited per identifier and per IP (3 per 10 minutes).
 * A new code replaces any earlier unused one for the same purpose.
 * `deliver: false` records nothing and sends nothing but still answers
 * "sent" — used for password reset when no account exists, so the response
 * never reveals whether an account exists.
 */
export async function requestOtp(
  identifier: string,
  channel: OtpChannel,
  opts: { purpose?: OtpPurpose; ip?: string; deliver?: boolean; userId?: string | null } = {},
): Promise<SendResult> {
  const purpose = opts.purpose ?? "LOGIN";
  const ip = opts.ip ?? "unknown";
  if (!channelConfigured(channel) && isProduction) {
    return {
      sent: false,
      status: 503,
      reason: channel === "SMS" ? "Codes by SMS aren't switched on yet. Please use email." : "Codes by email aren't switched on yet. Please use your phone.",
    };
  }
  const limit = await hit([`otp-send:id:${identifier}`, `otp-send:ip:${ip}`], SENDS_PER_10_MIN, TEN_MIN);
  if (!limit.ok) return { sent: false, status: 429, reason: waitMessage(limit.retryAfterSec) };
  if (opts.deliver === false) return { sent: true };

  const code = generateCode();
  await prisma.otpCode.updateMany({ where: { identifier, purpose, consumed: false }, data: { consumed: true } });
  const record = await prisma.otpCode.create({
    data: { identifier, purpose, code: hashCode(identifier, purpose, code), expiresAt: new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000) },
  });

  if (!channelConfigured(channel)) {
    console.log(`[OTP dev] ${purpose} code for ${identifier}: ${code} (valid ${OTP_TTL_MINUTES} min)`);
    await logAuthEvent("OTP_SENT", { identifier, ip, userId: opts.userId });
    return { sent: true };
  }
  try {
    if (channel === "SMS") await sendOtpSms(identifier, code);
    else await sendOtpEmail(identifier, code, OTP_TTL_MINUTES);
  } catch (err) {
    console.error(`[OTP] ${channel} delivery failed:`, err);
    await prisma.otpCode.delete({ where: { id: record.id } });
    await logAuthEvent("OTP_SEND_FAILED", { identifier, ip, userId: opts.userId });
    return { sent: false, status: 502, reason: "We couldn't send the code right now. Please try again in a minute." };
  }
  await logAuthEvent("OTP_SENT", { identifier, ip, userId: opts.userId });
  return { sent: true };
}

const REASONS: Record<string, string> = {
  none: "That code isn't valid any more. Please ask for a new one.",
  expired: "That code has expired. Please ask for a new one.",
  attempts: "Too many wrong tries for this code. Please ask for a new one.",
};

/** Checks and uses up a code. Rate limited to 10 checks per 10 minutes per IP. */
export async function verifyOtp(
  identifier: string,
  code: string,
  opts: { purpose?: OtpPurpose; ip?: string } = {},
): Promise<{ ok: true } | { ok: false; reason: string; status: number }> {
  const purpose = opts.purpose ?? "LOGIN";
  const ip = opts.ip ?? "unknown";
  const limit = await hit([`otp-verify:ip:${ip}`], VERIFIES_PER_10_MIN, TEN_MIN);
  if (!limit.ok) return { ok: false, status: 429, reason: waitMessage(limit.retryAfterSec) };

  const latest = await prisma.otpCode.findFirst({ where: { identifier, purpose, consumed: false }, orderBy: { createdAt: "desc" } });
  const result = checkCode(latest && { codeHash: latest.code, expiresAt: latest.expiresAt, attempts: latest.attempts, consumed: latest.consumed }, hashCode(identifier, purpose, code), new Date());
  if (!result.ok) {
    if (result.reason === "wrong" && latest) {
      await prisma.otpCode.update({ where: { id: latest.id }, data: { attempts: { increment: 1 } } });
    }
    await logAuthEvent("OTP_FAILED", { identifier, ip });
    if (result.reason === "wrong") {
      return {
        ok: false,
        status: 400,
        reason: (result.remaining ?? 0) > 0 ? `That code is wrong. ${result.remaining} ${result.remaining === 1 ? "try" : "tries"} left.` : REASONS.attempts,
      };
    }
    return { ok: false, status: 400, reason: REASONS[result.reason] };
  }
  // Single use: only the request that flips `consumed` wins.
  const used = await prisma.otpCode.updateMany({ where: { id: latest!.id, consumed: false }, data: { consumed: true } });
  if (used.count === 0) return { ok: false, status: 400, reason: REASONS.none };
  await logAuthEvent("OTP_VERIFIED", { identifier, ip });
  return { ok: true };
}

/** "+91XXXXXXXXXX" for a 10-digit Indian mobile, lower-cased email otherwise; null if invalid. */
export function normalizeIdentifier(channel: OtpChannel, raw: string): string | null {
  if (channel === "SMS") {
    const digits = raw.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
    return /^[6-9]\d{9}$/.test(digits) ? `+91${digits}` : null;
  }
  const email = raw.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254 ? email : null;
}

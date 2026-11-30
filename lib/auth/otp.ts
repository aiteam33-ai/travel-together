import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import { prisma } from "../db/client";
import { emailConfigured, isProduction, sendEmail, sendOtpSms, smsConfigured } from "../messaging/providers";

const OTP_TTL_MINUTES = 5;
const MAX_ATTEMPTS = 5;
const REQUEST_RATE_LIMIT_PER_HOUR = 5;

// Cryptographically random 6-digit code. Only its SHA-256 hash is stored,
// so a database leak doesn't reveal live codes.
function generateCode() {
  return randomInt(100000, 1000000).toString();
}
function hashCode(identifier: string, code: string) {
  return createHash("sha256").update(`${identifier}:${code}`).digest("hex");
}
function sameHash(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

// Unauthenticated endpoint (no userId yet to key off), so this limits by the
// identifier itself — stops someone from flooding a phone/email with OTP
// requests (SMS bombing) or bloating the OtpCode table.
async function checkRequestRateLimit(identifier: string): Promise<boolean> {
  const since = new Date(Date.now() - 60 * 60 * 1000);
  const count = await prisma.otpCode.count({ where: { identifier, createdAt: { gte: since } } });
  return count < REQUEST_RATE_LIMIT_PER_HOUR;
}

/** Which login channels can actually deliver a code right now. */
export function availableOtpChannels() {
  // Locally, an unconfigured channel still works via the console log below.
  return {
    sms: smsConfigured() || !isProduction,
    email: emailConfigured() || !isProduction,
  };
}

/**
 * Sends a login code through the real provider for that channel (Brevo for
 * email, 2Factor for SMS — see lib/messaging/providers.ts). In local
 * development an unconfigured channel logs the code to the server console
 * instead; in production it refuses rather than claim a code was sent.
 */
export async function requestOtp(
  identifier: string,
  channel: "SMS" | "EMAIL" = "SMS"
): Promise<{ sent: boolean; reason?: string }> {
  const configured = channel === "SMS" ? smsConfigured() : emailConfigured();
  if (!configured && isProduction) {
    return {
      sent: false,
      reason: channel === "SMS" ? "Login by mobile isn't available yet — please use email." : "Login by email isn't available yet — please use your mobile number.",
    };
  }
  if (!(await checkRequestRateLimit(identifier))) {
    return { sent: false, reason: "Too many OTP requests. Please try again in an hour." };
  }
  const code = generateCode();
  const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);
  const record = await prisma.otpCode.create({ data: { identifier, code: hashCode(identifier, code), expiresAt } });

  if (!configured) {
    console.log(`[OTP dev] code for ${identifier}: ${code} (valid ${OTP_TTL_MINUTES} min)`);
    return { sent: true };
  }

  try {
    if (channel === "SMS") {
      await sendOtpSms(identifier, code);
    } else {
      await sendEmail(
        identifier,
        `Your Parikrama Holidays login code: ${code}`,
        `Your Parikrama Holidays login code is ${code}. It's valid for ${OTP_TTL_MINUTES} minutes. If you didn't ask for this, you can ignore this email.`
      );
    }
  } catch (err) {
    console.error(`[OTP] ${channel} delivery failed for ${identifier}:`, err);
    // Don't leave an unusable code behind (or count it against the rate limit).
    await prisma.otpCode.delete({ where: { id: record.id } });
    return { sent: false, reason: "We couldn't send the code right now. Please try again in a minute." };
  }
  return { sent: true };
}

export async function verifyOtp(identifier: string, code: string): Promise<{ ok: boolean; reason?: string }> {
  const latest = await prisma.otpCode.findFirst({
    where: { identifier, consumed: false },
    orderBy: { createdAt: "desc" },
  });
  if (!latest) return { ok: false, reason: "No OTP requested for this identifier." };
  if (latest.expiresAt < new Date()) return { ok: false, reason: "OTP expired, please resend." };
  if (latest.attempts >= MAX_ATTEMPTS) return { ok: false, reason: "Too many attempts. Please request a new OTP." };

  if (!sameHash(latest.code, hashCode(identifier, code))) {
    await prisma.otpCode.update({ where: { id: latest.id }, data: { attempts: { increment: 1 } } });
    const remaining = MAX_ATTEMPTS - (latest.attempts + 1);
    if (remaining <= 0) return { ok: false, reason: "Too many attempts. Please request a new OTP." };
    return { ok: false, reason: `Incorrect code. ${remaining} attempt(s) left.` };
  }

  await prisma.otpCode.update({ where: { id: latest.id }, data: { consumed: true } });
  return { ok: true };
}

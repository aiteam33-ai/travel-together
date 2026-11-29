import { prisma } from "../db/client";
import { emailConfigured, sendEmail } from "../messaging/providers";

export type Channel = "EMAIL" | "SMS" | "WHATSAPP";

/**
 * Records every outgoing message in the outbox table (visible in admin), and
 * actually delivers EMAIL through Brevo when it's configured. SMS/WhatsApp
 * notifications are still outbox-only — login codes are sent separately by
 * lib/auth/otp.ts.
 */
export async function sendMessage(channel: Channel, toAddress: string, body: string, subject?: string) {
  await prisma.outboxMessage.create({ data: { channel, toAddress, body, subject } });
  if (channel === "EMAIL" && emailConfigured() && toAddress.includes("@")) {
    try {
      await sendEmail(toAddress, subject ?? "Parikrama Holidays", body);
    } catch (err) {
      // A failed notification email must never break the action that sent it
      // (e.g. a payment that already went through).
      console.error(`[outbox:EMAIL] delivery failed to ${toAddress}:`, err);
    }
    return;
  }
  console.log(`[outbox:${channel}] to=${toAddress} ${subject ? `subject="${subject}" ` : ""}body="${body}"`);
}

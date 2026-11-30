import { BRAND } from "../brand";

// Real delivery providers, each switched on purely by its env vars (set in
// Vercel → Project → Settings → Environment Variables). With a provider's vars
// missing, that channel is "not configured": in local development the app falls
// back to logging the message to the console, and in production login over
// that channel is hidden rather than pretending a code was sent.
//
//   Email (Brevo):  BREVO_API_KEY, EMAIL_FROM   (a sender address verified in Brevo)
//   SMS (2Factor):  TWOFACTOR_API_KEY           (optional: TWOFACTOR_OTP_TEMPLATE)

export function emailConfigured() {
  return Boolean(process.env.BREVO_API_KEY && process.env.EMAIL_FROM);
}

export function smsConfigured() {
  return Boolean(process.env.TWOFACTOR_API_KEY);
}

export const isProduction = process.env.NODE_ENV === "production";

export async function sendEmail(to: string, subject: string, text: string): Promise<void> {
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": process.env.BREVO_API_KEY!,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      sender: { email: process.env.EMAIL_FROM, name: BRAND.name },
      to: [{ email: to }],
      subject,
      textContent: text,
      htmlContent: `<p style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5">${escapeHtml(text)}</p>`,
    }),
  });
  if (!res.ok) {
    throw new Error(`Brevo email failed (${res.status}): ${(await res.text()).slice(0, 300)}`);
  }
}

// 2Factor sends the code on its own DLT-approved OTP template, so this works
// without registering a sender ID/template with TRAI first.
export async function sendOtpSms(phone: string, code: string): Promise<void> {
  const digits = phone.replace(/\D/g, ""); // "+91XXXXXXXXXX" → "91XXXXXXXXXX"
  const template = process.env.TWOFACTOR_OTP_TEMPLATE;
  const url =
    `https://2factor.in/API/V1/${encodeURIComponent(process.env.TWOFACTOR_API_KEY!)}/SMS/${digits}/${code}` +
    (template ? `/${encodeURIComponent(template)}` : "");
  const res = await fetch(url);
  const data = (await res.json().catch(() => null)) as { Status?: string; Details?: string } | null;
  if (!res.ok || data?.Status !== "Success") {
    throw new Error(`2Factor SMS failed (${res.status}): ${data?.Details ?? "no details"}`);
  }
}

function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

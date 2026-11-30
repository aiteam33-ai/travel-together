import { BRAND } from "../brand";

// Real delivery providers, each switched on purely by its env vars (set in
// Vercel → Project → Settings → Environment Variables). With a provider's vars
// missing, that channel is "not configured": in local development the app falls
// back to logging the message to the console, and in production login over
// that channel is hidden rather than pretending a code was sent.
//
//   Email (Brevo):  BREVO_API_KEY, BREVO_SENDER_EMAIL (verified in Brevo), BREVO_SENDER_NAME
//                   (EMAIL_FROM still accepted for the sender address)
//   SMS (2Factor):  TWOFACTOR_API_KEY, TWOFACTOR_TEMPLATE_NAME (your DLT-approved OTP template)

function senderEmail() {
  return process.env.BREVO_SENDER_EMAIL || process.env.EMAIL_FROM;
}
function senderName() {
  return process.env.BREVO_SENDER_NAME || BRAND.name;
}

export function emailConfigured() {
  return Boolean(process.env.BREVO_API_KEY && senderEmail());
}

export function smsConfigured() {
  return Boolean(process.env.TWOFACTOR_API_KEY);
}

export const isProduction = process.env.NODE_ENV === "production";

export async function sendEmail(to: string, subject: string, text: string, html?: string): Promise<void> {
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": process.env.BREVO_API_KEY!,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      sender: { email: senderEmail(), name: senderName() },
      to: [{ email: to }],
      subject,
      textContent: text,
      htmlContent: html ?? `<p style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5">${escapeHtml(text)}</p>`,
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
  const template = process.env.TWOFACTOR_TEMPLATE_NAME || process.env.TWOFACTOR_OTP_TEMPLATE;
  const url =
    `https://2factor.in/API/V1/${encodeURIComponent(process.env.TWOFACTOR_API_KEY!)}/SMS/${digits}/${code}` +
    (template ? `/${encodeURIComponent(template)}` : "");
  const res = await fetch(url);
  const data = (await res.json().catch(() => null)) as { Status?: string; Details?: string } | null;
  if (!res.ok || data?.Status !== "Success") {
    throw new Error(`2Factor SMS failed (${res.status}): ${data?.Details ?? "no details"}`);
  }
}

/** Branded login-code email (HTML + plain text). */
export function otpEmailContent(code: string, ttlMinutes: number) {
  const subject = `Your ${BRAND.name} login code: ${code}`;
  const text = `Your ${BRAND.name} login code is ${code}.\n\nIt's valid for ${ttlMinutes} minutes and can be used once.\n\nDidn't request this? You can safely ignore this email; nobody can sign in without the code.`;
  const html = `<!doctype html><html><body style="margin:0;background:#fff8f0;font-family:Arial,Helvetica,sans-serif;color:#16131f">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:24px;overflow:hidden">
<tr><td style="background:#0b0b14;padding:20px 28px;color:#ffffff;font-size:20px;font-weight:bold">${escapeHtml(BRAND.name)}</td></tr>
<tr><td style="padding:28px">
<p style="margin:0 0 12px;font-size:16px">Here's your login code:</p>
<p style="margin:0 0 16px;font-size:40px;letter-spacing:10px;font-weight:bold;color:#d9184f">${code}</p>
<p style="margin:0 0 8px;font-size:14px;color:#57536a">It's valid for ${ttlMinutes} minutes and can be used once.</p>
<p style="margin:0;font-size:14px;color:#57536a">Didn't request this? You can safely ignore this email; nobody can sign in without the code.</p>
</td></tr></table></td></tr></table></body></html>`;
  return { subject, text, html };
}

export async function sendOtpEmail(to: string, code: string, ttlMinutes: number): Promise<void> {
  const { subject, text, html } = otpEmailContent(code, ttlMinutes);
  await sendEmail(to, subject, text, html);
}

function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

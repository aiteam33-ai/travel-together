import { emailConfigured, sendEmail } from "../messaging/providers";
import { BRAND } from "../brand";

/**
 * "Your password was changed" message. Email when the account has one;
 * for phone-only accounts an SMS needs its own DLT template (2Factor's OTP
 * route only carries a code), so that case is logged until one is approved.
 * Never throws: a failed notice must not undo the password change.
 */
export async function notifyPasswordChanged(user: { email: string | null; phone: string | null }) {
  const contact = BRAND.supportEmail ? ` Contact us at ${BRAND.supportEmail}.` : " Reply to this email to reach us.";
  try {
    if (user.email && emailConfigured()) {
      await sendEmail(
        user.email,
        `Your ${BRAND.name} password was changed`,
        `Your ${BRAND.name} password was just changed, and your other devices were signed out.\n\nNot you?${contact}`,
      );
    } else if (user.phone) {
      console.log(`[notify] password changed for ${user.phone.slice(0, 3)}******${user.phone.slice(-4)} (SMS template pending)`);
    } else {
      console.log("[notify] password changed (no delivery channel configured)");
    }
  } catch (e) {
    console.error("[notify] password-changed message failed", e);
  }
}

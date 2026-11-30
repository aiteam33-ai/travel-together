// The ONE place for real-world business details shown to customers:
// contact numbers, email, GSTIN, address, branches, social links, hours.
//
// Every value marked TODO(owner) is deliberately empty until the business
// owner supplies the real one. The site hides anything that's empty rather
// than showing a made-up number — never put a placeholder value here.

export interface Branch {
  city: string;
  address: string;
  /** Display format, e.g. "+91 22 1234 5678". */
  phone: string | null;
}

export const BUSINESS = {
  name: "Parikrama Holidays",
  shortName: "Parikrama",
  tagline: "Know your whole trip cost, before you call anyone.",

  /** Customer support number in display format, e.g. "+91 22 1234 5678". */
  supportPhone: null as string | null, // TODO(owner): real support number

  /** WhatsApp Business number, digits only with country code, e.g. "912212345678". */
  whatsappNumber: null as string | null, // TODO(owner): real WhatsApp Business number

  /** Support inbox, e.g. "hello@yourdomain.in". */
  supportEmail: null as string | null, // TODO(owner): real support email

  /** 15-character GSTIN printed on invoices and the footer. */
  gstin: null as string | null, // TODO(owner): real GSTIN

  /** Registered office address (one line). */
  registeredAddress: null as string | null, // TODO(owner): registered office address

  /** e.g. "Mon–Sat, 9am–8pm IST". */
  supportHours: null as string | null, // TODO(owner): support hours

  /** Full profile URLs; leave null to hide an icon. */
  social: {
    instagram: null as string | null, // TODO(owner)
    facebook: null as string | null, // TODO(owner)
    youtube: null as string | null, // TODO(owner)
    x: null as string | null, // TODO(owner)
  },

  /** Offices shown in the footer and on /branches. */
  branches: [] as Branch[], // TODO(owner): real branch offices
};

/** `tel:` link for a display-format phone number. */
export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

/** WhatsApp click-to-chat link, or null when no WhatsApp number is set. */
export function whatsappHref(text?: string): string | null {
  if (!BUSINESS.whatsappNumber) return null;
  const base = `https://wa.me/${BUSINESS.whatsappNumber}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

/** India's national emergency number — a public fact, not business data. */
export const INDIA_EMERGENCY_NUMBER = "112";

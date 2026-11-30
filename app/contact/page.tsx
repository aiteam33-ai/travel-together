import { BRAND, telHref } from "@/lib/brand";
import EnquireButton from "@/app/components/EnquireButton";

export const metadata = {
  title: "Contact us",
  description: "Send us an enquiry about a tour, trek or pilgrimage and we'll get back to you.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <div className="max-w-xl">
      <h1 className="font-display tracking-tight text-2xl font-bold">Contact us</h1>
      <p className="mt-2 text-foreground-muted">
        {BRAND.supportPhone && <>Call us at <a href={telHref(BRAND.supportPhone)} className="font-semibold text-accent underline">{BRAND.supportPhone}</a>. </>}
        {BRAND.supportEmail && <>Write to <a href={`mailto:${BRAND.supportEmail}`} className="font-semibold text-accent underline">{BRAND.supportEmail}</a>. </>}
        Send us an enquiry below and we&apos;ll get back to you.
        {BRAND.supportHours && <> We&apos;re around {BRAND.supportHours}.</>}
      </p>
      <div className="mt-4">
        <EnquireButton tourId="" tourTitle="general enquiry" />
      </div>
    </div>
  );
}

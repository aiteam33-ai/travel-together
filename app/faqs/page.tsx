import JsonLd from "@/app/components/seo/JsonLd";
import { ALL_FAQ } from "@/app/components/landing/homeFaq";

export const metadata = {
  title: "Frequently asked questions",
  description: "Booking amount, cancellation, GST, women-only and senior-friendly departures, Jain food and more.",
  alternates: { canonical: "/faqs" },
};

export default function FaqsPage() {
  return (
    <div className="max-w-2xl">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: ALL_FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
        }}
      />
      <h1 className="font-display tracking-tight text-2xl font-bold">Frequently asked questions</h1>
      <div className="mt-4 space-y-2">
        {ALL_FAQ.map((f) => (
          <details key={f.q} className="rounded-lg border border-border bg-surface p-3">
            <summary className="flex min-h-11 cursor-pointer items-center font-semibold">{f.q}</summary>
            <p className="mt-2 text-sm text-foreground-muted">{f.a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}

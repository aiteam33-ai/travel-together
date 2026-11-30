export const metadata = {
  title: "Terms of service",
  description: "The terms that apply when you book a tour with Parikrama Holidays.",
  alternates: { canonical: "/policies/terms" },
};

export default function TermsPage() {
  return (
    <article className="prose max-w-2xl">
      <h1 className="font-display tracking-tight text-2xl font-bold">Terms of service</h1>
      <p className="mt-4 text-foreground-muted">
        Bookings are confirmed only on receipt of the booking amount shown at checkout. Prices are per person on
        twin sharing unless stated otherwise, and are subject to the departure-date pricing shown at the time of
        booking. Seats are held for 15 minutes during checkout and released if payment is not completed in that
        window. All tours are subject to availability and may be rescheduled or cancelled due to circumstances
        beyond our control, in which case a full refund or reschedule option will be offered.
      </p>
    </article>
  );
}

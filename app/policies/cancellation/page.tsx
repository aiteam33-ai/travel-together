export const metadata = {
  title: "Cancellation policy",
  description: "How cancellation fees work, by days before departure.",
  alternates: { canonical: "/policies/cancellation" },
};

export default function CancellationPolicyPage() {
  return (
    <article className="prose max-w-2xl">
      <h1 className="font-display tracking-tight text-2xl font-bold">Cancellation policy</h1>
      <p className="mt-4 text-foreground-muted">
        Each tour publishes its own cancellation fee table (by days before departure) on its detail page, since
        fee structures vary by tour type — treks and international tours often carry higher fees closer to
        departure because of non-refundable bookings we make on your behalf.
      </p>
      <p className="mt-4 text-foreground-muted">
        To cancel a confirmed booking, go to My Account → Bookings, open the booking, and use &ldquo;Cancel booking&rdquo;. The
        exact refund amount is shown before you confirm.
      </p>
    </article>
  );
}

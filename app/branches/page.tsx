import Link from "next/link";
import { BRAND, telHref } from "@/lib/brand";

export const metadata = {
  title: "Our branches",
  description: "Where to find Parikrama Holidays offices.",
  alternates: { canonical: "/branches" },
};

export default function BranchesPage() {
  const branches = BRAND.branches;
  return (
    <div>
      <h1 className="font-display tracking-tight text-2xl font-bold">Our branches</h1>
      {branches.length === 0 ? (
        <div className="mt-4 max-w-xl rounded-xl border border-dashed border-border bg-surface p-6">
          <p className="font-semibold">Office details are on their way.</p>
          <p className="mt-1 text-sm text-foreground-muted">
            We&apos;re adding our branch addresses here soon. Until then,{" "}
            <Link href="/contact" className="font-semibold text-accent underline">send us a message</Link> and we&apos;ll get back to you.
          </p>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {branches.map((b) => (
            <div key={b.city} className="rounded-xl border border-border bg-surface p-4">
              <p className="font-semibold">{b.city}</p>
              <p className="mt-1 text-sm text-foreground-muted">{b.address}</p>
              {b.phone && (
                <a href={telHref(b.phone)} className="mt-1 block text-sm hover:text-accent">{b.phone}</a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

import Link from "next/link";
import { Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center py-20 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-accent-soft text-accent">
        <Compass className="h-8 w-8" aria-hidden="true" />
      </span>
      <h1 className="font-display tracking-tight mt-6 text-3xl font-bold">We couldn&apos;t find that page</h1>
      <p className="mt-3 text-foreground-muted">
        The link may be old, or the tour may no longer be running. Have a look at what&apos;s on offer right now.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/tours"
          className="flex min-h-11 items-center rounded-md bg-accent px-5 font-semibold text-white press-feedback hover:bg-accent-strong"
        >
          Browse tours
        </Link>
        <Link
          href="/"
          className="flex min-h-11 items-center rounded-md border border-border px-5 font-semibold press-feedback hover:border-accent"
        >
          Go to homepage
        </Link>
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { BRAND, telHref } from "@/lib/brand";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center py-20 text-center">
      <h1 className="font-display tracking-tight text-3xl font-bold">Something went wrong</h1>
      <p className="mt-3 text-foreground-muted">
        Sorry — this page hit a problem loading. Please try again.
        {BRAND.supportPhone ? (
          <>
            {" "}If it keeps happening, call us on{" "}
            <a href={telHref(BRAND.supportPhone)} className="font-semibold text-accent underline">
              {BRAND.supportPhone}
            </a>
            .
          </>
        ) : (
          <>
            {" "}If it keeps happening,{" "}
            <Link href="/contact" className="font-semibold text-accent underline">
              let us know
            </Link>
            .
          </>
        )}
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="min-h-11 rounded-md bg-accent px-5 font-semibold text-white press-feedback hover:bg-accent-strong"
        >
          Try again
        </button>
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

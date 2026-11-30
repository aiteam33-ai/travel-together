"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight } from "lucide-react";

// Big sign-off above the footer links. Hidden on the homepage, which ends
// with its own call to action right above it.
export default function FooterSignoff() {
  const pathname = usePathname();
  if (pathname === "/") return null;
  return (
    <div className="mx-auto flex max-w-[1440px] flex-col gap-6 border-b border-border px-6 py-12 md:flex-row md:items-end md:justify-between md:py-16">
      <div>
        <p className="font-display text-4xl font-extrabold leading-[1.05] tracking-tight md:text-6xl">
          Ready when <em className="not-italic text-sunset">you</em> are.
        </p>
        <p className="font-hand mt-3 text-2xl text-marigold-ink">bring snacks, we&apos;ll bring the plan</p>
      </div>
      <Link
        href="/tours"
        className="inline-flex min-h-12 items-center gap-2 self-start rounded-full bg-accent px-7 text-sm font-semibold text-white press-feedback hover:bg-accent-strong md:self-auto"
      >
        Find your trip
        <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </div>
  );
}

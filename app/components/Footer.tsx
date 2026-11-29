import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BRAND } from "@/lib/brand";
import { prisma } from "@/lib/db/client";
import { FooterCompanyLinks, FooterPolicyLinks, FooterBranchesHeading } from "./FooterLinks";

export default async function Footer() {
  const branches = await prisma.branch.findMany();
  return (
    <footer className="mt-24 border-t border-border bg-surface print:hidden">
      {/* Sign-off */}
      <div className="mx-auto flex max-w-[1440px] flex-col gap-6 border-b border-border px-6 py-12 md:flex-row md:items-end md:justify-between md:py-16">
        <div>
          <p className="font-display text-4xl font-semibold leading-[1.05] tracking-tight md:text-6xl">
            Go somewhere, <em className="italic text-accent">together.</em>
          </p>
          <p className="font-hand mt-3 text-2xl text-marigold">we&apos;ll handle the boring bits</p>
        </div>
        <Link
          href="/tours"
          className="inline-flex min-h-12 items-center gap-2 self-start rounded-full bg-accent px-7 text-sm font-semibold text-white press-feedback hover:bg-accent-strong md:self-auto"
        >
          Find your trip
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-8 px-6 py-10 md:grid-cols-4">
        <div>
          <p className="font-display text-2xl font-semibold text-accent">{BRAND.shortName}</p>
          <p className="mt-2 text-sm text-foreground-muted">{BRAND.tagline}</p>
          <p className="mt-3 text-sm">{BRAND.supportPhone}</p>
          <p className="text-sm">{BRAND.supportEmail}</p>
        </div>
        <FooterCompanyLinks />
        <FooterPolicyLinks />
        <div>
          <FooterBranchesHeading />
          <ul className="mt-2 space-y-1 text-sm text-foreground-muted">
            {branches.slice(0, 4).map((b) => (
              <li key={b.id}>{b.city}: {b.phone}</li>
            ))}
          </ul>
        </div>
      </div>
      <p className="border-t border-border px-6 py-4 text-center text-xs text-foreground-muted">
        © {new Date().getFullYear()} {BRAND.name}. GSTIN {BRAND.gstin}. All tours subject to availability.
      </p>
    </footer>
  );
}

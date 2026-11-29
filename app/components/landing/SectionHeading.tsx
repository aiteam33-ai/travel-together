import Link from "next/link";
import { ArrowRight } from "lucide-react";

// One heading pattern for every homepage section: a small accent label, a
// display-font title and an optional line of supporting copy, with an optional
// "see all" style link aligned to the right on wider screens.
export default function SectionHeading({
  eyebrow,
  title,
  subtitle,
  action,
  tone = "default",
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  action?: { href: string; label: string };
  tone?: "default" | "inverted";
}) {
  const inverted = tone === "inverted";
  return (
    <div className="mb-6 flex flex-col gap-3 md:mb-8 md:flex-row md:items-end md:justify-between">
      <div className="max-w-2xl">
        <p className={`font-heading text-xs font-bold uppercase tracking-[0.18em] ${inverted ? "text-white/80" : "text-accent"}`}>
          {eyebrow}
        </p>
        <h2 className="font-heading mt-2 text-2xl font-bold leading-tight md:text-3xl">{title}</h2>
        {subtitle && (
          <p className={`mt-2 text-base leading-relaxed ${inverted ? "text-white/85" : "text-foreground-muted"}`}>{subtitle}</p>
        )}
      </div>
      {action && (
        <Link
          href={action.href}
          className={`group inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold ${inverted ? "text-white" : "text-accent"}`}
        >
          {action.label}
          <ArrowRight size={16} aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1" />
        </Link>
      )}
    </div>
  );
}

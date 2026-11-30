import Link from "next/link";
import { ArrowRight } from "lucide-react";
import HandNote from "../ui/HandNote";

// One heading pattern for every section: a small label, a warm serif title
// (pass a node to italicise or scribble-underline a word), an optional line
// of supporting copy, an optional handwritten aside, and an optional
// "see all" link aligned right on wider screens.
export default function SectionHeading({
  eyebrow,
  title,
  subtitle,
  note,
  action,
  tone = "default",
}: {
  eyebrow: string;
  title: React.ReactNode;
  subtitle?: string;
  note?: string;
  action?: { href: string; label: string };
  tone?: "default" | "inverted";
}) {
  const inverted = tone === "inverted";
  return (
    <div className="mb-7 flex flex-col gap-3 md:mb-10 md:flex-row md:items-end md:justify-between">
      <div className="max-w-2xl">
        <p className={`font-heading text-xs font-bold uppercase tracking-[0.2em] ${inverted ? "text-white/80" : "text-accent"}`}>
          {eyebrow}
        </p>
        <h2 className="font-display mt-2 text-3xl font-extrabold leading-[1.1] tracking-tight md:text-[2.6rem]">{title}</h2>
        {subtitle && (
          <p className={`mt-3 text-base leading-relaxed md:text-lg ${inverted ? "text-white/85" : "text-foreground-muted"}`}>{subtitle}</p>
        )}
        {note && <HandNote className="mt-3" tone={inverted ? "white" : "marigold"}>{note}</HandNote>}
      </div>
      {action && (
        <Link
          href={action.href}
          className={`group inline-flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
            inverted ? "border-white/40 text-white hover:bg-white/10" : "border-border text-foreground hover:border-accent hover:text-accent"
          }`}
        >
          {action.label}
          <ArrowRight size={16} aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1" />
        </Link>
      )}
    </div>
  );
}

/**
 * A little handwritten margin note with a curly arrow — the kind of aside a
 * friend scribbles next to the important bit. Use sparingly (one per
 * section at most) or it stops feeling personal.
 */
export default function HandNote({
  children,
  className = "",
  arrow = "left",
  tone = "marigold",
}: {
  children: React.ReactNode;
  className?: string;
  arrow?: "left" | "down" | "none";
  tone?: "marigold" | "accent" | "white";
}) {
  const color = tone === "white" ? "text-white/90" : tone === "accent" ? "text-accent" : "text-marigold-ink";
  return (
    <span className={`font-hand inline-flex items-center gap-1.5 text-xl leading-none md:text-2xl ${color} ${className}`}>
      {arrow === "left" && (
        <svg aria-hidden="true" viewBox="0 0 40 24" className="h-5 w-8 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M38 6 C 26 2, 12 6, 6 16" />
          <path d="M3 9 L 6 17 L 13 14" />
        </svg>
      )}
      <span>{children}</span>
      {arrow === "down" && (
        <svg aria-hidden="true" viewBox="0 0 24 36" className="h-7 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M6 2 C 18 10, 18 22, 10 32" />
          <path d="M5 26 L 10 33 L 16 28" />
        </svg>
      )}
    </span>
  );
}

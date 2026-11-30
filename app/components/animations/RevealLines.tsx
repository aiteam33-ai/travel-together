/**
 * Splits children into lines (one per array entry) and reveals each by
 * sliding up from behind an overflow-hidden mask, staggered 0.1s apart.
 * Plays once on load — pure CSS, so the headline is in the server HTML
 * and animates without waiting for JavaScript. Reduced motion: the global
 * rule shortens the animation to nothing.
 */
export default function RevealLines({
  lines,
  as: Tag = "span",
  className,
  lineClassName,
}: {
  lines: React.ReactNode[];
  as?: keyof React.JSX.IntrinsicElements;
  className?: string;
  lineClassName?: string;
}) {
  const Component = Tag as React.ElementType;
  return (
    <Component className={className}>
      {lines.map((line, i) => (
        <span key={i} className={`block overflow-hidden ${lineClassName ?? ""}`}>
          <span className="anim-reveal-line block" style={{ animationDelay: `${i * 100}ms` }}>
            {line}
          </span>
        </span>
      ))}
    </Component>
  );
}

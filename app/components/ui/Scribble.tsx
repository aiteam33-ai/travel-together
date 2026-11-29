/**
 * Wraps a word or phrase with a hand-drawn marigold underline that draws
 * itself in once. Purely decorative — the text itself is unchanged.
 */
export default function Scribble({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={`relative inline-block whitespace-nowrap ${className}`}>
      <span className="relative z-10">{children}</span>
      <svg
        aria-hidden="true"
        viewBox="0 0 300 20"
        preserveAspectRatio="none"
        className="absolute -bottom-1 left-0 z-0 h-[0.42em] w-full text-marigold"
      >
        <path
          className="scribble-path"
          d="M4 13 C 60 4, 120 4, 170 9 S 260 16, 296 6"
          fill="none"
          stroke="currentColor"
          strokeWidth="6"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

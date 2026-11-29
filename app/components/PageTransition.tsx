"use client";

import { usePathname } from "next/navigation";

/**
 * CSS-only page-content fade on navigation (Stage 6). Header and floating
 * buttons live outside this wrapper so they stay still. Keyed by pathname so
 * the fade restarts per page; respects reduced motion via globals.css.
 */
export default function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  // No fade on the full-screen welcome intro: while an ancestor is fading
  // (opacity < 1) it traps the intro's z-index, so the site header/footer
  // flashed over it and the screen appeared to jolt on load.
  return (
    <div key={pathname} className={pathname === "/welcome" ? undefined : "page-fade-in"}>
      {children}
    </div>
  );
}

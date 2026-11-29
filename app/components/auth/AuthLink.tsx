"use client";

import Link from "next/link";
import { useAuth } from "./AuthContext";
import { openLogin } from "./openLogin";

const PROTECTED_PREFIXES = ["/socials", "/account", "/checkout"];

// A link to a page that needs an account: signed in, it's an ordinary link;
// signed out, clicking it opens the login dialog in place and continues to the
// page once they've logged in — instead of bouncing them to the homepage with
// a login popup they didn't ask for.
export default function AuthLink({
  href,
  className,
  children,
  ...rest
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
  "aria-label"?: string;
  "aria-current"?: "page" | undefined;
}) {
  const { user, loading } = useAuth();
  const needsLogin = PROTECTED_PREFIXES.some((p) => href === p || href.startsWith(`${p}/`));

  if (needsLogin && !loading && !user) {
    return (
      <button type="button" onClick={() => openLogin(href)} className={className} {...rest}>
        {children}
      </button>
    );
  }

  return (
    <Link href={href} className={className} {...rest}>
      {children}
    </Link>
  );
}

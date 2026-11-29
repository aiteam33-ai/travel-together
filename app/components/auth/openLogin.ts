// The site has one login dialog, owned by the Header. Anything that needs the
// visitor to sign in (and only then) asks for it through this event instead of
// mounting its own copy or redirecting to a "?login=1" page.
export const OPEN_LOGIN_EVENT = "open-login";

export function openLogin(next?: string) {
  window.dispatchEvent(new CustomEvent(OPEN_LOGIN_EVENT, { detail: { next } }));
}

// Only same-site paths — a `next` taken from the URL must never send someone
// to another domain after logging in (open redirect).
export function safeNextPath(next: string | null | undefined): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return null;
  return next;
}

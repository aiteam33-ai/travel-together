"use client";

import Link from "next/link";
import { Suspense } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BRAND, telHref } from "@/lib/brand";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { HINDI_ENABLED } from "@/lib/i18n/dictionary";
import dynamic from "next/dynamic";
import { OPEN_LOGIN_EVENT, safeNextPath } from "../auth/openLogin";
import AuthLink from "../auth/AuthLink";
import { useAuth } from "../auth/AuthContext";
import { useWishlist } from "../WishlistContext";
import { useCompare } from "../CompareContext";
import { useSocials } from "../SocialsContext";
import MegaMenu from "./MegaMenu";
import Breadcrumbs from "./Breadcrumbs";
import ThemeToggle from "../ThemeToggle";

// Loaded only when someone opens it — most visits never do.
const LoginModal = dynamic(() => import("../auth/LoginModal"), { ssr: false });

export default function Header() {
  const { t, locale, setLocale } = useLocale();
  const { user, loading } = useAuth();
  const { count: wishlistCount } = useWishlist();
  const { ids: compareIds } = useCompare();
  const { unreadCount } = useSocials();
  // The site's one login dialog. It opens only when someone asks to sign in:
  // the Login button, an action that needs an account (openLogin()), or a
  // direct visit to a login-only page (the server redirects that here with
  // ?login=1&next=<path>). Nothing else shows it.
  const [loginOpen, setLoginOpen] = useState(false);
  const [loginNext, setLoginNext] = useState<string | null>(null);


  useEffect(() => {
    const onOpen = (e: Event) => {
      setLoginNext(safeNextPath((e as CustomEvent<{ next?: string }>).detail?.next));
      setLoginOpen(true);
    };
    window.addEventListener(OPEN_LOGIN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_LOGIN_EVENT, onOpen);
  }, []);
  const [condensed, setCondensed] = useState(false);
  // On the homepage the header starts transparent over the dark hero, then
  // becomes a floating glass pill once you scroll (on every page).
  const isHome = usePathname() === "/";
  const overHero = isHome && !condensed;
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let lastY = window.scrollY;
    function onScroll() {
      const y = window.scrollY;
      setCondensed(y > 80);
      // Hide while scrolling down past the header's own height (so it
      // doesn't flicker right at the top), show again on any upward scroll —
      // the standard "give the page room, but never make nav hard to find"
      // pattern.
      if (y > lastY && y > 120) setHidden(true);
      else if (y < lastY) setHidden(false);
      lastY = y;
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Other sticky bars positioned just below the header (e.g. the tour detail
  // page's section tabs) read these off <html>: --header-h to sit exactly
  // under the header (its height varies with breadcrumbs, the condensed
  // state and screen width, so no fixed px offset fits), and .header-hidden
  // to slide up into its spot while it's hidden instead of leaving a gap.
  const headerRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const update = () => document.documentElement.style.setProperty("--header-h", `${el.offsetHeight}px`);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("header-hidden", hidden);
  }, [hidden]);

  return (
    <>
    <header
      ref={headerRef}
      className={`sticky top-0 z-40 print:hidden transition-transform duration-300 ${hidden ? "-translate-y-full" : "translate-y-0"} ${
        condensed ? "px-2 pt-2 md:px-4" : overHero ? "nav-on-dark" : "border-b border-border/70 bg-surface/80 backdrop-blur-lg"
      }`}
    >
      <a href="#main-content" className="skip-link">Skip to content</a>
      <div
        className={`mx-auto flex items-center justify-between gap-4 ${
          condensed ? "glass-pill max-w-[1240px] px-4 py-2 md:px-5" : "max-w-[1440px] px-6 py-3"
        }`}
      >
        <Link href="/" className="font-heading text-xl font-bold text-accent" lang="en">
          {BRAND.shortName}
        </Link>

        <MegaMenu />

        <div className="flex items-center gap-3">

          {HINDI_ENABLED && (
            <button
              type="button"
              onClick={() => setLocale(locale === "en" ? "hi" : "en")}
              className="min-h-11 rounded-md border border-border px-2 text-sm font-medium press-feedback"
              aria-label="Switch language"
            >
              {locale === "en" ? "हिंदी" : "English"}
            </button>
          )}

          {BRAND.supportPhone && (
            <a href={telHref(BRAND.supportPhone)} className="hidden text-sm font-medium lg:inline">
              {BRAND.supportPhone}
            </a>
          )}

          <ThemeToggle />

          <AuthLink href="/account/wishlist" className="relative hidden min-h-11 min-w-11 items-center justify-center rounded-md lg:flex" aria-label="Wishlist">
            <span aria-hidden="true">♡</span>
            {wishlistCount > 0 && (
              <span className="badge-pop absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-xs font-semibold text-white">
                {wishlistCount}
              </span>
            )}
          </AuthLink>

          {user && (
            <Link href="/socials" className="relative hidden min-h-11 items-center rounded-md px-2 text-sm font-medium lg:flex" aria-label="My Socials">
              My Socials
              {unreadCount > 0 && (
                <span className="badge-pop absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-xs font-semibold text-white">
                  {unreadCount}
                </span>
              )}
            </Link>
          )}

          <Link
            href={compareIds.length > 0 ? `/compare?ids=${compareIds.join(",")}` : "/compare"}
            className="relative hidden min-h-11 min-w-11 items-center justify-center rounded-md lg:flex"
            aria-label="Compare"
          >
            <span aria-hidden="true">⇄</span>
            {compareIds.length > 0 && (
              <span className="badge-pop absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-xs font-semibold text-white">
                {compareIds.length}
              </span>
            )}
          </Link>

          {loading ? null : user ? (
            <Link href="/account" className="min-h-11 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-white press-feedback hover:bg-accent-strong flex items-center">
              {t("nav.account")}
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => {
                setLoginNext(null);
                setLoginOpen(true);
              }}
              className="min-h-11 rounded-md bg-accent px-3 text-sm font-semibold text-white press-feedback hover:bg-accent-strong"
            >
              {t("nav.login")}
            </button>
          )}
        </div>
      </div>
      {/* Kept in place (invisible) while condensed so the header's height, and the page below it, never jump. */}
      <div className={condensed ? "pointer-events-none opacity-0" : undefined} aria-hidden={condensed || undefined}>
        <Breadcrumbs />
      </div>
    </header>
    {/* Outside <header> on purpose: the header's transform (it slides away
        on scroll) and backdrop blur would otherwise pin this fixed-position
        dialog to the header — half off-screen once you've scrolled. */}
    {/* Only this tiny watcher reads the URL, in its own Suspense boundary, so
        the header itself still renders on the server for pre-built pages. */}
    <Suspense fallback={null}>
      <LoginFromUrl
        onOpen={(next) => {
          setLoginNext(next);
          setLoginOpen(true);
        }}
      />
    </Suspense>
    {loginOpen && (
      <LoginModal
        onClose={() => setLoginOpen(false)}
        onSuccess={loginNext ? () => window.location.assign(loginNext) : undefined}
      />
    )}
    </>
  );
}

// Opens the login dialog when a login-only page redirects here with
// ?login=1&next=<path> (works on client-side navigations too).
function LoginFromUrl({ onOpen }: { onOpen: (next: string | null) => void }) {
  const searchParams = useSearchParams();
  const { user, loading } = useAuth();
  useEffect(() => {
    if (loading || searchParams.get("login") !== "1") return;
    const next = safeNextPath(searchParams.get("next"));
    // Strip the flag straight away so a refresh, Back, or a shared copy of
    // this URL never pops the dialog up again on its own.
    const url = new URL(window.location.href);
    url.searchParams.delete("login");
    url.searchParams.delete("next");
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    if (user) {
      if (next) window.location.assign(next);
      return;
    }
    onOpen(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, loading, user]);
  return null;
}

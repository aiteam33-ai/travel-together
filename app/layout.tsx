import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Bricolage_Grotesque, Caveat } from "next/font/google";
import "./globals.css";
import { BRAND } from "@/lib/brand";
import { SITE_URL } from "@/lib/site";
import JsonLd from "./components/seo/JsonLd";
import { LocaleProvider } from "@/lib/i18n/LocaleContext";
import { AuthProvider } from "./components/auth/AuthContext";
import { CompareProvider } from "./components/CompareContext";
import { ToastProvider } from "./components/ToastContext";
import { WishlistProvider } from "./components/WishlistContext";
import { SocialsProvider } from "./components/SocialsContext";
import Header from "./components/nav/Header";
import Footer from "./components/Footer";
import BottomTabBar from "./components/nav/BottomTabBar";
import HelpButton from "./components/floating/HelpButton";
import CompareTray from "./components/floating/CompareTray";
import BackToTop from "./components/floating/BackToTop";
import TopLoadingBar from "./components/nav/TopLoadingBar";
import PageTransition from "./components/PageTransition";
import { FloatingStackProvider } from "./components/floating/FloatingStackContext";
import LenisProvider from "./components/motion/LenisProvider";

// Body font: Plus Jakarta Sans. Not preloaded (it swaps in with a
// size-matched fallback, so no layout shift) to keep the main image first.
// Devanagari falls back to Noto Sans Devanagari.
const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"], weight: ["400", "500", "600", "700"], preload: false });
// Headings: Bricolage Grotesque, big and bold. Preloaded because the hero
// headline uses it and a late swap would shift the layout.
const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"], weight: ["600", "700", "800"] });
// Handwritten face for the occasional margin note.
const caveat = Caveat({ variable: "--font-caveat", subsets: ["latin"], weight: ["500"] });

// Applies the user's saved theme before paint (no flash of the wrong theme).
// Defaults to light — dark mode is opt-in via the toggle, not automatic from
// the OS preference, per the site's "parents/senior travellers too" audience.
const NO_FLASH_THEME_SCRIPT = `
(function() {
  try {
    if (localStorage.getItem('theme') === 'dark') {
      document.documentElement.classList.add('dark');
    }
  } catch (e) {}
})();
`;

const SITE_DESCRIPTION =
  "Group tours, treks and pilgrimages across India and abroad — see the whole trip cost upfront and plan it together with your people.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${BRAND.name} — Tours, Treks & Pilgrimages`,
    template: `%s | ${BRAND.name}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: BRAND.name,
  openGraph: {
    type: "website",
    siteName: BRAND.name,
    locale: "en_IN",
    title: `${BRAND.name} — Tours, Treks & Pilgrimages`,
    description: SITE_DESCRIPTION,
  },
  twitter: { card: "summary_large_image" },
};

// Organization structured data — contact details appear only once they're
// filled in config/business.ts (never placeholders).
const ORGANIZATION_LD = {
  "@context": "https://schema.org",
  "@type": "TravelAgency",
  name: BRAND.name,
  url: SITE_URL,
  logo: `${SITE_URL}/icon.svg`,
  description: SITE_DESCRIPTION,
  ...(BRAND.supportPhone ? { telephone: BRAND.supportPhone } : {}),
  ...(BRAND.supportEmail ? { email: BRAND.supportEmail } : {}),
  ...(BRAND.registeredAddress ? { address: { "@type": "PostalAddress", streetAddress: BRAND.registeredAddress, addressCountry: "IN" } } : {}),
  ...(Object.values(BRAND.social).some(Boolean) ? { sameAs: Object.values(BRAND.social).filter(Boolean) } : {}),
  areaServed: "IN",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${jakarta.variable} ${bricolage.variable} ${caveat.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: NO_FLASH_THEME_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <JsonLd data={ORGANIZATION_LD} />
        <LocaleProvider>
          <AuthProvider>
            <CompareProvider>
              <ToastProvider>
                <WishlistProvider>
                  <SocialsProvider>
                    <FloatingStackProvider>
                      <LenisProvider />
                      {/* Always rendered — chromeless routes (e.g. /welcome) cover
                          this with their own fixed, full-viewport overlay rather
                          than this layout deciding per-request what to render.
                          That decision used to read headers() here, which forces
                          every single page in the app into fully dynamic (no
                          static generation) rendering — a sitewide performance
                          cost paid on every route just for one chromeless page. */}
                      <TopLoadingBar />
                      <Header />
                      <main id="main-content" className="mx-auto w-full max-w-[1440px] flex-1 px-6 py-8 pb-24 md:pb-8">
                        <PageTransition>{children}</PageTransition>
                      </main>
                      <Footer />
                      <HelpButton />
                      <CompareTray />
                      <BackToTop />
                      <BottomTabBar />
                    </FloatingStackProvider>
                  </SocialsProvider>
                </WishlistProvider>
              </ToastProvider>
            </CompareProvider>
          </AuthProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}

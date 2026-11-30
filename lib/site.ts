// Public base URL used for canonical links, the sitemap, Open Graph and
// structured data. Set NEXT_PUBLIC_SITE_URL once a custom domain is live.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://travel-together-xdc2.vercel.app").replace(/\/$/, "");

export function absoluteUrl(path = "/"): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Robots setting for private pages (account, checkout, groups, admin). */
export const NO_INDEX = { index: false, follow: false } as const;

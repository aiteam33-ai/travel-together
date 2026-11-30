import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Private or per-user pages (they also carry a noindex tag).
      disallow: ["/api/", "/admin", "/account", "/checkout", "/socials", "/invite", "/overview"],
    },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}

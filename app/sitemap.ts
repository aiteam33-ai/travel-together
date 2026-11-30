import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db/client";
import { BLOG_POSTS } from "@/lib/content/blog";
import { absoluteUrl } from "@/lib/site";

// Regenerated hourly so new tours show up without a redeploy.
export const revalidate = 3600;

const STATIC_PAGES: { path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"] }[] = [
  { path: "/", priority: 1, changeFrequency: "daily" },
  { path: "/tours", priority: 0.9, changeFrequency: "daily" },
  { path: "/destinations", priority: 0.8, changeFrequency: "weekly" },
  { path: "/trip-cost-calculator", priority: 0.8, changeFrequency: "weekly" },
  { path: "/my-socials", priority: 0.7, changeFrequency: "monthly" },
  { path: "/compare", priority: 0.5, changeFrequency: "monthly" },
  { path: "/faqs", priority: 0.6, changeFrequency: "monthly" },
  { path: "/blog", priority: 0.6, changeFrequency: "weekly" },
  { path: "/about", priority: 0.5, changeFrequency: "yearly" },
  { path: "/contact", priority: 0.5, changeFrequency: "yearly" },
  { path: "/branches", priority: 0.4, changeFrequency: "yearly" },
  { path: "/policies/cancellation", priority: 0.3, changeFrequency: "yearly" },
  { path: "/policies/privacy", priority: 0.3, changeFrequency: "yearly" },
  { path: "/policies/terms", priority: 0.3, changeFrequency: "yearly" },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const tours = await prisma.tour.findMany({ select: { slug: true, createdAt: true } });
  const now = new Date();

  return [
    ...STATIC_PAGES.map((p) => ({ url: absoluteUrl(p.path), lastModified: now, changeFrequency: p.changeFrequency, priority: p.priority })),
    ...tours.map((t) => ({ url: absoluteUrl(`/tours/${t.slug}`), lastModified: t.createdAt, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...BLOG_POSTS.map((p) => ({ url: absoluteUrl(`/blog/${p.slug}`), changeFrequency: "yearly" as const, priority: 0.5 })),
  ];
}

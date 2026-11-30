import Link from "next/link";
import { BLOG_POSTS } from "@/lib/content/blog";

export const metadata = {
  title: "Travel guides & tips",
  description: "Packing lists, trek prep, pilgrimage planning for seniors and how taxes on tour packages work.",
  alternates: { canonical: "/blog" },
};

export default function BlogPage() {
  return (
    <div>
      <h1 className="font-display tracking-tight text-2xl font-bold">Blog</h1>
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {BLOG_POSTS.map((p) => (
          <Link key={p.slug} href={`/blog/${p.slug}`} className="rounded-xl border border-border bg-surface p-4 hover:border-accent">
            <p className="font-semibold">{p.title}</p>
            <p className="mt-1 text-sm text-foreground-muted">{p.excerpt}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

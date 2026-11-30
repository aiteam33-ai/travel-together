import type { Metadata } from "next";
import { NO_INDEX } from "@/lib/site";

// Group pages are private to their members: never in search results.
export const metadata: Metadata = { title: "My Socials", robots: NO_INDEX };

export default function SocialsLayout({ children }: { children: React.ReactNode }) {
  return children;
}

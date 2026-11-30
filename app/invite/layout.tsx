import type { Metadata } from "next";
import { NO_INDEX } from "@/lib/site";

// Invite links are private: never in search results.
export const metadata: Metadata = { title: "Join a group", robots: NO_INDEX };

export default function InviteLayout({ children }: { children: React.ReactNode }) {
  return children;
}

import type { Metadata } from "next";
import { NO_INDEX } from "@/lib/site";

// Checkout pages are per-booking and private: never in search results.
export const metadata: Metadata = { title: "Checkout", robots: NO_INDEX };

export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return children;
}

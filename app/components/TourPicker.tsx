"use client";

import { useRouter } from "next/navigation";

// Switching tour starts a fresh calculation for that tour (the old
// departure/city/traveller settings belong to the previous tour).
export default function TourPicker({ tours, selectedSlug }: { tours: { slug: string; title: string }[]; selectedSlug: string }) {
  const router = useRouter();
  return (
    <label className="mt-6 block max-w-md text-sm font-medium">
      Tour
      <select
        value={selectedSlug}
        onChange={(e) => router.push(`/trip-cost-calculator?tourSlug=${encodeURIComponent(e.target.value)}`, { scroll: false })}
        className="mt-1 min-h-11 w-full rounded-lg border border-border bg-background px-3"
      >
        {tours.map((t) => (
          <option key={t.slug} value={t.slug}>{t.title}</option>
        ))}
      </select>
    </label>
  );
}

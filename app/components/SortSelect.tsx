"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { SORT_LABELS } from "@/lib/listing/filters";

export default function SortSelect() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const current = searchParams.get("sort") ?? "";

  function onChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const params = new URLSearchParams(searchParams.toString());
    if (e.target.value) params.set("sort", e.target.value);
    else params.delete("sort");
    const q = params.toString();
    router.push(q ? `/tours?${q}` : "/tours", { scroll: false });
  }

  return (
    <label className="flex items-center gap-2 text-sm font-medium">
      Sort By
      <select value={current} onChange={onChange} className="min-h-11 rounded-full border border-border bg-surface px-3">
        <option value="">Relevance</option>
        {Object.entries(SORT_LABELS).map(([value, label]) => (
          <option key={value} value={value}>{label}</option>
        ))}
      </select>
    </label>
  );
}

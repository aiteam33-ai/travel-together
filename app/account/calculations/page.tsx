import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { formatDateIST, formatRupees } from "@/lib/pricing/format";
import StaggerReveal from "@/app/components/motion/StaggerReveal";

export default async function SavedCalculationsPage() {
  const user = await requireUser();
  const calcs = await prisma.savedCalculation.findMany({ where: { userId: user.id }, include: { tour: true }, orderBy: { createdAt: "desc" } });

  return (
    <div>
      <h1 className="font-display tracking-tight text-2xl font-bold">Saved calculations</h1>
      {calcs.length === 0 ? (
        <p className="mt-4 text-foreground-muted">No saved calculations yet.</p>
      ) : (
        <StaggerReveal as="ul" className="mt-4 space-y-2">
          {calcs.map((c) => {
            const output = JSON.parse(c.outputJson);
            return (
              <li key={c.id} className="rounded-lg border border-border bg-surface p-3">
                <Link href={`/tours/${c.tour.slug}`} className="font-semibold hover:text-accent">{c.tour.title}</Link>
                <p className="text-sm text-foreground-muted">
                  Saved {formatDateIST(c.createdAt)} · Grand total {output.grandTotal ? formatRupees(output.grandTotal) : "—"}
                </p>
              </li>
            );
          })}
        </StaggerReveal>
      )}
    </div>
  );
}

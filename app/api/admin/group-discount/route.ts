import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser, isAdminUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";

const schema = z.object({ minTravellers: z.number().int().min(2), discountPerPersonPaise: z.number().int().min(0) });

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!isAdminUser(user)) return NextResponse.json({ error: "Admin only" }, { status: 403 });
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid tier" }, { status: 400 });
  await prisma.groupDiscountTier.create({ data: { ...parsed.data, effectiveFrom: new Date() } });
  await prisma.auditLog.create({
    data: {
      adminUserId: user.id,
      entity: "GroupDiscountTier",
      key: `minTravellers:${parsed.data.minTravellers}`,
      oldValue: null,
      newValue: String(parsed.data.discountPerPersonPaise),
    },
  });
  return NextResponse.json({ ok: true });
}

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { normalizeIdentifier, verifyOtp } from "@/lib/auth/otp";
import { clientIp } from "@/lib/auth/login-limit";
import { logAuthEvent } from "@/lib/auth/audit";
import { prisma } from "@/lib/db/client";

// Adds (or replaces) the account's phone or email after proving it with a code.
const schema = z.object({ identifier: z.string().min(3).max(254), channel: z.enum(["SMS", "EMAIL"]), code: z.string().regex(/^\d{6}$/) });

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter the 6-digit code." }, { status: 400 });
  const { channel } = parsed.data;
  const identifier = normalizeIdentifier(channel, parsed.data.identifier);
  if (!identifier) return NextResponse.json({ error: "Enter a valid phone number or email." }, { status: 400 });
  const ip = clientIp(req.headers);

  const result = await verifyOtp(identifier, parsed.data.code, { purpose: "ADD_IDENTIFIER", ip });
  if (!result.ok) return NextResponse.json({ error: result.reason }, { status: result.status });

  const field = channel === "SMS" ? { phone: identifier } : { email: identifier };
  const taken = await prisma.user.findFirst({ where: { ...field, NOT: { id: user.id } }, select: { id: true } });
  if (taken) return NextResponse.json({ error: "That is already used by another account." }, { status: 409 });
  const now = new Date();
  await prisma.user.update({
    where: { id: user.id },
    data: channel === "SMS" ? { phone: identifier, phoneVerifiedAt: now } : { email: identifier, emailVerifiedAt: now },
  });
  await logAuthEvent("IDENTIFIER_ADDED", { userId: user.id, identifier, ip });
  return NextResponse.json({ ok: true });
}

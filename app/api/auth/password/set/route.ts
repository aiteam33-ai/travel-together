import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { hashPassword, passwordProblem } from "@/lib/auth/password";
import { clientIp } from "@/lib/auth/login-limit";
import { logAuthEvent } from "@/lib/auth/audit";
import { prisma } from "@/lib/db/client";

// First password for a signed-in account that doesn't have one yet.
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  if (user.passwordHash) return NextResponse.json({ error: "You already have a password. Use Change password instead." }, { status: 409 });
  if (!user.email && !user.phone) {
    return NextResponse.json({ error: "Add a phone or email first, so you have something to log in with." }, { status: 400 });
  }
  const parsed = z.object({ password: z.string() }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter a password." }, { status: 400 });
  const weak = passwordProblem(parsed.data.password);
  if (weak) return NextResponse.json({ error: weak }, { status: 400 });
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(parsed.data.password), passwordUpdatedAt: new Date() } });
  await logAuthEvent("PASSWORD_SET", { userId: user.id, ip: clientIp(req.headers) });
  return NextResponse.json({ ok: true });
}

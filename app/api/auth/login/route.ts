import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/client";
import { createSession } from "@/lib/auth/session";
import { dummyPasswordHash, verifyPassword } from "@/lib/auth/password";
import { clientIp, loginLocked, recordLoginAttempt } from "@/lib/auth/login-limit";

const schema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).max(128),
});

// One message for every failure, so it never reveals which emails have accounts.
const WRONG = "Email or password is incorrect.";

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: WRONG }, { status: 400 });
  const { email, password } = parsed.data;

  const ip = clientIp(req.headers);
  if (await loginLocked(email, ip)) {
    return NextResponse.json({ error: "Too many failed attempts. Please wait 15 minutes and try again." }, { status: 429 });
  }

  const user = await prisma.user.findUnique({ where: { email } });
  const ok = await verifyPassword(password, user?.passwordHash ?? (await dummyPasswordHash()));
  await recordLoginAttempt(email, ip, ok && !!user?.passwordHash);
  if (!ok || !user?.passwordHash) return NextResponse.json({ error: WRONG }, { status: 401 });

  await createSession(user.id);
  return NextResponse.json({ ok: true, user: { id: user.id, name: user.name } });
}

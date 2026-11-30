import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/client";
import { createSession } from "@/lib/auth/session";
import { normalizeIdentifier } from "@/lib/auth/otp";
import { dummyPasswordHash, verifyPassword } from "@/lib/auth/password";
import { clientIp, loginLocked, recordLoginAttempt } from "@/lib/auth/login-limit";

// Log in with email OR Indian mobile number, plus password.
const schema = z.object({
  email: z.string().trim().max(254).optional(),
  identifier: z.string().trim().max(254).optional(),
  password: z.string().min(1).max(128),
});

// One message for every failure, so it never reveals which emails have accounts.
const WRONG = "Email or password is incorrect.";

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: WRONG }, { status: 400 });
  const { password } = parsed.data;
  const raw = (parsed.data.identifier ?? parsed.data.email ?? "").trim();
  const email = raw.includes("@") ? normalizeIdentifier("EMAIL", raw) : normalizeIdentifier("SMS", raw);
  if (!email) return NextResponse.json({ error: WRONG }, { status: 400 });

  const ip = clientIp(req.headers);
  if (await loginLocked(email, ip)) {
    return NextResponse.json({ error: "Too many failed attempts. Please wait 15 minutes and try again." }, { status: 429 });
  }

  const user = await prisma.user.findFirst({ where: email.includes("@") ? { email } : { phone: email } });
  const ok = await verifyPassword(password, user?.passwordHash ?? (await dummyPasswordHash()));
  await recordLoginAttempt(email, ip, ok && !!user?.passwordHash);
  if (!ok || !user?.passwordHash) return NextResponse.json({ error: WRONG }, { status: 401 });

  await createSession(user.id);
  return NextResponse.json({ ok: true, user: { id: user.id, name: user.name } });
}

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { normalizeIdentifier, verifyOtp } from "@/lib/auth/otp";
import { hashPassword, passwordProblem } from "@/lib/auth/password";
import { createSession, destroyAllSessionsForUser } from "@/lib/auth/session";
import { clientIp } from "@/lib/auth/login-limit";
import { logAuthEvent } from "@/lib/auth/audit";
import { notifyPasswordChanged } from "@/lib/auth/account-notify";
import { prisma } from "@/lib/db/client";

// Forgot password: a code sent to the phone/email proves ownership, then a new password is set.
const schema = z.object({
  identifier: z.string().min(3).max(254),
  channel: z.enum(["SMS", "EMAIL"]),
  code: z.string().regex(/^\d{6}$/),
  password: z.string(),
});

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Check the code and password." }, { status: 400 });
  const { channel } = parsed.data;
  const identifier = normalizeIdentifier(channel, parsed.data.identifier);
  if (!identifier) return NextResponse.json({ error: "Enter a valid phone number or email." }, { status: 400 });
  const weak = passwordProblem(parsed.data.password);
  if (weak) return NextResponse.json({ error: weak }, { status: 400 });

  const ip = clientIp(req.headers);
  const result = await verifyOtp(identifier, parsed.data.code, { purpose: "RESET_PASSWORD", ip });
  if (!result.ok) return NextResponse.json({ error: result.reason }, { status: result.status });

  const user = await prisma.user.findFirst({ where: channel === "SMS" ? { phone: identifier } : { email: identifier } });
  if (!user) return NextResponse.json({ error: "That code isn't valid any more. Please ask for a new one." }, { status: 400 });
  const now = new Date();
  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: await hashPassword(parsed.data.password),
      passwordUpdatedAt: now,
      ...(channel === "SMS" ? { phoneVerifiedAt: user.phoneVerifiedAt ?? now } : { emailVerifiedAt: user.emailVerifiedAt ?? now }),
    },
  });
  await destroyAllSessionsForUser(user.id);
  await createSession(user.id);
  await logAuthEvent("PASSWORD_RESET", { userId: user.id, identifier, ip });
  await notifyPasswordChanged(user);
  return NextResponse.json({ ok: true, user: { id: user.id, name: user.name } });
}

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { destroyOtherSessions, getCurrentUser } from "@/lib/auth/session";
import { hashPassword, passwordProblem, verifyPassword } from "@/lib/auth/password";
import { verifyOtp } from "@/lib/auth/otp";
import { clientIp, loginLocked, recordLoginAttempt } from "@/lib/auth/login-limit";
import { logAuthEvent } from "@/lib/auth/audit";
import { notifyPasswordChanged } from "@/lib/auth/account-notify";
import { prisma } from "@/lib/db/client";

// Needs the current password, or a fresh code sent to the account's phone/email.
const schema = z.object({
  newPassword: z.string(),
  currentPassword: z.string().max(128).optional(),
  code: z.string().regex(/^\d{6}$/).optional(),
  identifier: z.string().optional(), // which of the account's contacts the code went to
});

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Check the form." }, { status: 400 });
  const { newPassword, currentPassword, code, identifier } = parsed.data;
  const weak = passwordProblem(newPassword);
  if (weak) return NextResponse.json({ error: weak }, { status: 400 });
  const ip = clientIp(req.headers);
  const lockKey = `user:${user.id}`;

  if (currentPassword !== undefined) {
    if (await loginLocked(lockKey, ip)) {
      return NextResponse.json({ error: "Too many failed attempts. Please wait 15 minutes, or use a code instead." }, { status: 429 });
    }
    const ok = !!user.passwordHash && (await verifyPassword(currentPassword, user.passwordHash));
    await recordLoginAttempt(lockKey, ip, ok);
    if (!ok) return NextResponse.json({ error: "Your current password is incorrect." }, { status: 401 });
  } else if (code && identifier && (identifier === user.email || identifier === user.phone)) {
    const result = await verifyOtp(identifier, code, { purpose: "CHANGE_PASSWORD", ip });
    if (!result.ok) return NextResponse.json({ error: result.reason }, { status: result.status });
  } else {
    return NextResponse.json({ error: "Enter your current password, or use a code." }, { status: 400 });
  }

  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(newPassword), passwordUpdatedAt: new Date() } });
  await destroyOtherSessions(user.id);
  await logAuthEvent("PASSWORD_CHANGED", { userId: user.id, ip });
  await notifyPasswordChanged(user);
  return NextResponse.json({ ok: true });
}

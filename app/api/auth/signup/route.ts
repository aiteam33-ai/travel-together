import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/client";
import { createSession } from "@/lib/auth/session";
import { hashPassword, passwordProblem } from "@/lib/auth/password";
import { clientIp, loginLocked, recordLoginAttempt } from "@/lib/auth/login-limit";

const schema = z.object({
  name: z.string().trim().min(2, "Enter your name (at least 2 letters).").max(40, "Keep your name under 40 letters."),
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(254),
  password: z.string(),
  consent: z.literal(true, { error: "Please agree to the privacy policy to create your account." }),
});

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check your details." }, { status: 400 });
  const { name, email, password } = parsed.data;

  const weak = passwordProblem(password);
  if (weak) return NextResponse.json({ error: weak }, { status: 400 });

  // Sign-ups count against the same IP limit, so accounts can't be mass-created.
  const ip = clientIp(req.headers);
  if (await loginLocked(email, ip)) {
    return NextResponse.json({ error: "Too many attempts. Please wait 15 minutes and try again." }, { status: 429 });
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    await recordLoginAttempt(email, ip, false);
    return NextResponse.json({ error: "An account with this email already exists. Log in instead." }, { status: 409 });
  }

  const user = await prisma.user.create({ data: { name, email, passwordHash: await hashPassword(password), passwordUpdatedAt: new Date(), consentAt: new Date() } });
  await createSession(user.id);
  return NextResponse.json({ ok: true, user: { id: user.id, name: user.name } });
}

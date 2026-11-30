import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { normalizeIdentifier, verifyOtp } from "@/lib/auth/otp";
import { createSession } from "@/lib/auth/session";
import { clientIp } from "@/lib/auth/login-limit";
import { prisma } from "@/lib/db/client";
import { addSystemFeedEntry } from "@/lib/groups/feed";

const schema = z.object({
  identifier: z.string().min(3).max(254),
  code: z.string().regex(/^\d{6}$/),
  channel: z.enum(["SMS", "EMAIL"]).optional(),
  isEmail: z.boolean().optional(), // older clients
  name: z.string().trim().max(40).optional(),
  consent: z.boolean().default(false),
});

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter the 6-digit code." }, { status: 400 });
  const channel = parsed.data.channel ?? (parsed.data.isEmail ? "EMAIL" : "SMS");
  const identifier = normalizeIdentifier(channel, parsed.data.identifier);
  if (!identifier) return NextResponse.json({ error: "Enter a valid phone number or email." }, { status: 400 });
  const isEmail = channel === "EMAIL";

  let user = await prisma.user.findFirst({ where: isEmail ? { email: identifier } : { phone: identifier } });
  // DPDP: a new account needs consent before we create it (checked before the code is used up).
  if (!user && !parsed.data.consent) {
    return NextResponse.json({ error: "Please agree to the privacy policy to create your account.", consentRequired: true }, { status: 400 });
  }

  const result = await verifyOtp(identifier, parsed.data.code, { purpose: "LOGIN", ip: clientIp(req.headers) });
  if (!result.ok) return NextResponse.json({ error: result.reason }, { status: result.status });

  const now = new Date();
  const isNewUser = !user;
  if (!user) {
    user = await prisma.user.create({
      data: isEmail
        ? { email: identifier, emailVerifiedAt: now, name: parsed.data.name || null, consentAt: now }
        : { phone: identifier, phoneVerifiedAt: now, name: parsed.data.name || null, consentAt: now },
    });
  } else {
    user = await prisma.user.update({
      where: { id: user.id },
      data: {
        ...(isEmail ? { emailVerifiedAt: user.emailVerifiedAt ?? now } : { phoneVerifiedAt: user.phoneVerifiedAt ?? now }),
        ...(parsed.data.name && !user.name ? { name: parsed.data.name } : {}),
      },
    });
  }
  await createSession(user.id);

  // Someone invited by phone becomes "joined" the moment they sign in with that number.
  if (!isEmail) {
    const invited = await prisma.groupMember.findMany({ where: { phone: identifier, userId: null, status: "INVITED" } });
    for (const m of invited) {
      await prisma.groupMember.update({ where: { id: m.id }, data: { userId: user.id, status: "JOINED", consentAt: now, name: user.name ?? m.name } });
      await addSystemFeedEntry(m.groupId, `${user.name ?? m.name} joined.`);
    }
  }
  return NextResponse.json({ ok: true, isNewUser, needsName: !user.name, user: { id: user.id, name: user.name } });
}

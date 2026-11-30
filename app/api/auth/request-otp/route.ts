import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { normalizeIdentifier, requestOtp } from "@/lib/auth/otp";
import { clientIp } from "@/lib/auth/login-limit";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";

const schema = z.object({
  identifier: z.string().min(3).max(254),
  channel: z.enum(["SMS", "EMAIL"]),
  purpose: z.enum(["LOGIN", "RESET_PASSWORD", "ADD_IDENTIFIER", "CHANGE_PASSWORD"]).default("LOGIN"),
});

// The answer is the same whether or not an account exists for the identifier.
export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid phone number or email." }, { status: 400 });
  const { channel, purpose } = parsed.data;
  const identifier = normalizeIdentifier(channel, parsed.data.identifier);
  if (!identifier) {
    return NextResponse.json(
      { error: channel === "SMS" ? "Enter a valid 10-digit Indian mobile number." : "Enter a valid email address." },
      { status: 400 },
    );
  }
  const ip = clientIp(req.headers);
  const field = channel === "SMS" ? { phone: identifier } : { email: identifier };

  let deliver = true;
  let userId: string | null = null;
  if (purpose === "RESET_PASSWORD") {
    const user = await prisma.user.findFirst({ where: field, select: { id: true } });
    deliver = !!user; // no account: answer "sent" without sending anything
    userId = user?.id ?? null;
  } else if (purpose === "ADD_IDENTIFIER" || purpose === "CHANGE_PASSWORD") {
    const me = await getCurrentUser();
    if (!me) return NextResponse.json({ error: "Please log in first." }, { status: 401 });
    userId = me.id;
    if (purpose === "CHANGE_PASSWORD" && me.phone !== identifier && me.email !== identifier) {
      return NextResponse.json({ error: "Use the phone or email on your account." }, { status: 400 });
    }
    if (purpose === "ADD_IDENTIFIER") {
      const taken = await prisma.user.findFirst({ where: { ...field, NOT: { id: me.id } }, select: { id: true } });
      if (taken) return NextResponse.json({ error: "That is already used by another account." }, { status: 409 });
    }
  }

  const result = await requestOtp(identifier, channel, { purpose, ip, deliver, userId });
  if (!result.sent) return NextResponse.json({ error: result.reason }, { status: result.status });
  return NextResponse.json({ sent: true, identifier });
}

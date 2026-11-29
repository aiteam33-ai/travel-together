import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/client";
import { createSession } from "@/lib/auth/session";

// "Continue as guest": a brand-new account with just a name — no phone or
// email, so it can't be used to reach anyone else's account. This is what
// lets visitors use My Socials and Account while SMS/email delivery for
// login codes isn't configured. A guest account lives on this device (its
// session cookie); signing out ends it.
const schema = z.object({
  name: z.string().trim().min(2, "Enter your name (at least 2 letters).").max(40, "Keep your name under 40 letters."),
});

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Enter your name." }, { status: 400 });
  }
  const user = await prisma.user.create({ data: { name: parsed.data.name } });
  await createSession(user.id);
  return NextResponse.json({ ok: true, user: { id: user.id, name: user.name } });
}

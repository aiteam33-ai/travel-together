import { prisma } from "../db/client";

/** "+919876543210" → "+91******3210"; "priya@gmail.com" → "pr***@gmail.com". */
export function maskIdentifier(id: string): string {
  if (id.includes("@")) {
    const [user, domain] = id.split("@");
    return `${user.slice(0, 2)}***@${domain}`;
  }
  return id.length > 4 ? `${id.slice(0, 3)}${"*".repeat(Math.max(0, id.length - 7))}${id.slice(-4)}` : "****";
}

export async function logAuthEvent(type: string, opts: { userId?: string | null; identifier?: string; ip?: string } = {}) {
  try {
    await prisma.authEvent.create({
      data: { type, userId: opts.userId ?? null, identifier: opts.identifier ? maskIdentifier(opts.identifier) : null, ip: opts.ip ?? null },
    });
  } catch (e) {
    console.error("[auth-audit] failed", e); // never block sign-in on logging
  }
}

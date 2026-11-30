import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/session";
import { availableOtpChannels } from "@/lib/auth/otp";
import LogoutButtons from "@/app/components/account/LogoutButtons";
import SecurityPanel from "./SecurityPanel";

export const metadata: Metadata = { title: "Login & security" };
export const dynamic = "force-dynamic";

export default async function SecurityPage() {
  const user = await requireUser();
  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-extrabold">Login &amp; security</h1>
      <SecurityPanel
        email={user.email}
        phone={user.phone}
        emailVerified={!!user.emailVerifiedAt}
        phoneVerified={!!user.phoneVerifiedAt}
        hasPassword={!!user.passwordHash}
        passwordUpdatedAt={user.passwordUpdatedAt?.toISOString() ?? null}
        channels={availableOtpChannels()}
      />
      <section className="rounded-3xl border border-border bg-surface p-5">
        <h2 className="font-semibold">Sessions</h2>
        <p className="mt-1 text-sm text-foreground-muted">Log out here, or everywhere you&apos;re signed in.</p>
        <LogoutButtons />
      </section>
    </div>
  );
}

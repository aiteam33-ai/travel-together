import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { NO_INDEX } from "@/lib/site";
import { getCurrentUser } from "@/lib/auth/session";
import AccountNav from "@/app/components/account/AccountNav";

export const metadata: Metadata = { title: { default: "My account", template: "%s | My account" }, robots: NO_INDEX };

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/");

  return (
    <div className="grid grid-cols-1 gap-8 md:grid-cols-[200px_1fr]">
      <AccountNav userName={user.name} />
      <div>{children}</div>
    </div>
  );
}

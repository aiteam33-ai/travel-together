import type { Metadata } from "next";
import { NO_INDEX } from "@/lib/site";
import LoginPanel from "./LoginPanel";

export const metadata: Metadata = { title: "Log in", robots: NO_INDEX };

export default function LoginPage() {
  return (
    <div className="mx-auto w-full max-w-md py-4 md:py-10">
      <LoginPanel />
    </div>
  );
}

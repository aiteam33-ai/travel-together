import { NextResponse } from "next/server";
import { availableOtpChannels } from "@/lib/auth/otp";

// Read at request time so it reflects the env vars of the running deployment.
export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json(availableOtpChannels());
}

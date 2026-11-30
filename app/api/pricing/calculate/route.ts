import { NextRequest, NextResponse } from "next/server";
import { calculatorRequestSchema } from "@/lib/validation/calculator";
import { quoteTrip, PricingRequestError } from "@/lib/pricing";
import { getCurrentUser } from "@/lib/auth/session";
import { logEvent } from "@/lib/groups/access";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = calculatorRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  try {
    const { input, output } = await quoteTrip(parsed.data);
    // Fire-and-forget: the client already debounces calls to this route, so this
    // no longer runs per keystroke, but the analytics write still shouldn't make
    // the user wait on their price update.
    getCurrentUser()
      .then((user) => logEvent("CALCULATOR_USED", user?.id, { tourId: input.tourId }))
      .catch(() => {});
    return NextResponse.json({ input, output });
  } catch (e) {
    if (e instanceof PricingRequestError) return NextResponse.json({ error: { formErrors: [e.message] } }, { status: 400 });
    console.error(e);
    return NextResponse.json({ error: { formErrors: ["Could not compute pricing for this departure."] } }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from "next/server";
import { calculatorRequestSchema } from "@/lib/validation/calculator";
import { quoteTrip, PricingRequestError } from "@/lib/pricing";
import { generateCalculationPdf } from "@/lib/pdf/invoice";
import { prisma } from "@/lib/db/client";
import { z } from "zod";

const schema = calculatorRequestSchema.extend({ tourId: z.string() });

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const requestedTour = await prisma.tour.findUnique({ where: { id: parsed.data.tourId }, select: { id: true } });
  if (!requestedTour) return NextResponse.json({ error: "Tour not found" }, { status: 404 });

  let quote;
  try {
    quote = await quoteTrip(parsed.data);
  } catch (e) {
    if (e instanceof PricingRequestError) return NextResponse.json({ error: e.message }, { status: 400 });
    throw e;
  }
  const { output } = quote;
  // Title the PDF from the departure's own tour, not the tourId the browser sent.
  const tour = await prisma.tour.findUniqueOrThrow({ where: { id: quote.input.tourId } });
  const pdfBytes = await generateCalculationPdf({ tourTitle: tour.title, output });

  return new NextResponse(Buffer.from(pdfBytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="trip-cost-${tour.slug}.pdf"`,
    },
  });
}

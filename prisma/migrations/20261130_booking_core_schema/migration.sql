-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('CUSTOMER', 'ADMIN');

-- CreateEnum
CREATE TYPE "BookingStatus" AS ENUM ('HELD', 'PARTIALLY_PAID', 'PAID', 'CANCELLED', 'COMPLETED');

-- CreateEnum
CREATE TYPE "RefundStatus" AS ENUM ('REQUESTED', 'APPROVED', 'REJECTED', 'PROCESSED');

-- AlterTable (hand-edited: convert in place — the generated SQL dropped the
-- column and lost every booking's status). CONFIRMED was "fully paid";
-- a fully paid booking whose trip is marked done becomes COMPLETED.
-- Any unknown value maps to NULL, which the NOT NULL column rejects, so the
-- whole migration aborts instead of guessing.
ALTER TABLE "Booking" ALTER COLUMN "status" TYPE "BookingStatus" USING (
  CASE
    WHEN "status" = 'CONFIRMED' AND "trackerStage" = 'TRIP_COMPLETED' THEN 'COMPLETED'
    WHEN "status" = 'CONFIRMED' THEN 'PAID'
    WHEN "status" IN ('HELD', 'PARTIALLY_PAID', 'PAID', 'CANCELLED', 'COMPLETED') THEN "status"
    ELSE NULL
  END
)::"BookingStatus";
ALTER TABLE "Booking" ALTER COLUMN "status" SET DEFAULT 'HELD';

-- AlterTable
ALTER TABLE "Departure" ADD COLUMN     "pickupPoints" TEXT NOT NULL DEFAULT '[]',
ADD COLUMN     "seatsHeld" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Payment" ADD COLUMN     "gatewayOrderId" TEXT,
ADD COLUMN     "gatewayPaymentId" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "role" "UserRole" NOT NULL DEFAULT 'CUSTOMER';

-- CreateTable
CREATE TABLE "TourDay" (
    "id" TEXT NOT NULL,
    "tourId" TEXT NOT NULL,
    "dayNumber" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "overnightCity" TEXT,
    "meals" TEXT,

    CONSTRAINT "TourDay_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TourImage" (
    "id" TEXT NOT NULL,
    "tourId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "alt" TEXT NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "TourImage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CancellationSlab" (
    "id" TEXT NOT NULL,
    "tourId" TEXT NOT NULL,
    "daysBefore" INTEGER NOT NULL,
    "feePercent" INTEGER NOT NULL,

    CONSTRAINT "CancellationSlab_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Traveller" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "age" INTEGER,
    "gender" TEXT,
    "idType" TEXT,
    "mealPreference" TEXT,

    CONSTRAINT "Traveller_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Refund" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "amountPaise" INTEGER NOT NULL,
    "feePaise" INTEGER NOT NULL DEFAULT 0,
    "status" "RefundStatus" NOT NULL DEFAULT 'REQUESTED',
    "reason" TEXT,
    "gatewayRefundId" TEXT,
    "requestedById" TEXT NOT NULL,
    "decidedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decidedAt" TIMESTAMP(3),
    "processedAt" TIMESTAMP(3),

    CONSTRAINT "Refund_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TourDay_tourId_dayNumber_key" ON "TourDay"("tourId", "dayNumber");

-- CreateIndex
CREATE UNIQUE INDEX "TourImage_tourId_position_key" ON "TourImage"("tourId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "CancellationSlab_tourId_daysBefore_key" ON "CancellationSlab"("tourId", "daysBefore");

-- CreateIndex
CREATE UNIQUE INDEX "Refund_gatewayRefundId_key" ON "Refund"("gatewayRefundId");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_gatewayPaymentId_key" ON "Payment"("gatewayPaymentId");

-- AddForeignKey
ALTER TABLE "TourDay" ADD CONSTRAINT "TourDay_tourId_fkey" FOREIGN KEY ("tourId") REFERENCES "Tour"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TourImage" ADD CONSTRAINT "TourImage_tourId_fkey" FOREIGN KEY ("tourId") REFERENCES "Tour"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CancellationSlab" ADD CONSTRAINT "CancellationSlab_tourId_fkey" FOREIGN KEY ("tourId") REFERENCES "Tour"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Traveller" ADD CONSTRAINT "Traveller_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Refund" ADD CONSTRAINT "Refund_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Refund" ADD CONSTRAINT "Refund_requestedById_fkey" FOREIGN KEY ("requestedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Refund" ADD CONSTRAINT "Refund_decidedById_fkey" FOREIGN KEY ("decidedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;



-- ======================================================================
-- Data backfill (hand-written). Copies existing JSON/flag data into the new
-- tables and columns. Nothing old is dropped: the JSON columns and isAdmin
-- stay as a fallback until a later migration removes them (with approval).
-- ======================================================================

-- Roles from the old admin flag.
UPDATE "User" SET "role" = 'ADMIN' WHERE "isAdmin" = true;

-- Itinerary days from Tour.itinerary  ([{day,title,description}]).
INSERT INTO "TourDay" ("id", "tourId", "dayNumber", "title", "description")
SELECT gen_random_uuid()::text, t."id", (d->>'day')::int, COALESCE(d->>'title', ''), COALESCE(d->>'description', '')
FROM "Tour" t, jsonb_array_elements(t."itinerary"::jsonb) AS d
ON CONFLICT ("tourId", "dayNumber") DO NOTHING;

-- Photos: hero at position 0, then the comma-separated gallery in order.
INSERT INTO "TourImage" ("id", "tourId", "url", "alt", "position")
SELECT gen_random_uuid()::text, t."id", t."heroImage", t."title" || ' — main photo', 0
FROM "Tour" t
WHERE t."heroImage" <> ''
ON CONFLICT ("tourId", "position") DO NOTHING;

INSERT INTO "TourImage" ("id", "tourId", "url", "alt", "position")
SELECT gen_random_uuid()::text, t."id", trim(g.url), t."title" || ' — photo ' || g.ord, g.ord::int
FROM "Tour" t, unnest(string_to_array(t."gallery", ',')) WITH ORDINALITY AS g(url, ord)
WHERE trim(g.url) <> ''
ON CONFLICT ("tourId", "position") DO NOTHING;

-- Cancellation steps from Tour.cancellationPolicy ([{daysBefore,feePercent}]).
INSERT INTO "CancellationSlab" ("id", "tourId", "daysBefore", "feePercent")
SELECT gen_random_uuid()::text, t."id", (c->>'daysBefore')::int, round((c->>'feePercent')::numeric)::int
FROM "Tour" t, jsonb_array_elements(t."cancellationPolicy"::jsonb) AS c
ON CONFLICT ("tourId", "daysBefore") DO NOTHING;

-- Travellers from Booking.travellersJson.details ([{name,age,mealChoice,gender?}]).
INSERT INTO "Traveller" ("id", "bookingId", "name", "age", "gender", "mealPreference")
SELECT gen_random_uuid()::text, b."id",
       COALESCE(NULLIF(x->>'name', ''), 'Traveller'),
       CASE WHEN (x->>'age') ~ '^[0-9]+$' THEN (x->>'age')::int END,
       x->>'gender',
       x->>'mealChoice'
FROM "Booking" b, jsonb_array_elements(COALESCE(b."travellersJson"::jsonb -> 'details', '[]'::jsonb)) AS x;

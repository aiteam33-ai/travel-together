-- AlterTable
ALTER TABLE "Coupon" ADD COLUMN     "minDaysBeforeDeparture" INTEGER;


-- EARLYBIRD10 is described as "10% off for bookings made 60+ days in
-- advance" but nothing enforced it; make the rule match its description.
UPDATE "Coupon" SET "minDaysBeforeDeparture" = 60 WHERE "code" = 'EARLYBIRD10';

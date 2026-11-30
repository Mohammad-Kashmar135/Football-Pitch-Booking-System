CREATE TYPE "BookingStatus" AS ENUM ('CONFIRMED', 'CANCELLED');

CREATE TABLE "bookings" (
    "id" UUID NOT NULL,
    "code" VARCHAR(32) NOT NULL,
    "pitchId" VARCHAR(64) NOT NULL,
    "bookingDate" DATE NOT NULL,
    "startHour" INTEGER NOT NULL,
    "endHour" INTEGER NOT NULL,
    "durationHours" INTEGER NOT NULL,
    "customerName" VARCHAR(120) NOT NULL,
    "customerPhone" VARCHAR(20) NOT NULL,
    "totalPrice" INTEGER NOT NULL,
    "status" "BookingStatus" NOT NULL DEFAULT 'CONFIRMED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "cancelledAt" TIMESTAMP(3),

    CONSTRAINT "bookings_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "bookings_hours_check" CHECK ("startHour" >= 0 AND "endHour" <= 24 AND "endHour" > "startHour"),
    CONSTRAINT "bookings_duration_check" CHECK ("durationHours" IN (1, 2) AND "endHour" - "startHour" = "durationHours"),
    CONSTRAINT "bookings_price_check" CHECK ("totalPrice" >= 0)
);

CREATE UNIQUE INDEX "bookings_code_key" ON "bookings"("code");
CREATE INDEX "bookings_pitchId_bookingDate_status_idx" ON "bookings"("pitchId", "bookingDate", "status");

CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE "bookings"
ADD CONSTRAINT "bookings_no_active_overlap"
EXCLUDE USING gist (
  "pitchId" WITH =,
  "bookingDate" WITH =,
  int4range("startHour", "endHour", '[)') WITH &&
)
WHERE ("status" = 'CONFIRMED');

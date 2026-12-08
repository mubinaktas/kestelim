-- CreateEnum
CREATE TYPE "LibraryResourceType" AS ENUM ('DESK', 'ROOM', 'EVENT');

-- CreateEnum
CREATE TYPE "LibraryReservationStatus" AS ENUM ('BOOKED', 'CHECKED_IN', 'COMPLETED', 'CANCELLED', 'RELEASED_NO_SHOW');

-- CreateEnum
CREATE TYPE "CheckinMethod" AS ENUM ('QR', 'STAFF');

-- CreateTable
CREATE TABLE "library_resources" (
    "id" UUID NOT NULL,
    "unit_id" UUID NOT NULL,
    "type" "LibraryResourceType" NOT NULL,
    "name" TEXT NOT NULL,
    "zone" TEXT,
    "floor" SMALLINT,
    "capacity" SMALLINT NOT NULL DEFAULT 1,
    "features" TEXT[],
    "layout_x" SMALLINT,
    "layout_y" SMALLINT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "library_resources_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "library_rules" (
    "id" UUID NOT NULL,
    "unit_id" UUID NOT NULL,
    "open_minute" SMALLINT NOT NULL DEFAULT 540,
    "close_minute" SMALLINT NOT NULL DEFAULT 1440,
    "slot_granularity_min" SMALLINT NOT NULL DEFAULT 30,
    "max_block_minutes" SMALLINT NOT NULL DEFAULT 180,
    "max_minutes_per_day" SMALLINT NOT NULL DEFAULT 360,
    "book_ahead_days" SMALLINT NOT NULL DEFAULT 1,
    "checkin_early_minutes" SMALLINT NOT NULL DEFAULT 5,
    "checkin_grace_minutes" SMALLINT NOT NULL DEFAULT 15,
    "no_show_limit" SMALLINT NOT NULL DEFAULT 3,
    "no_show_window_days" SMALLINT NOT NULL DEFAULT 30,
    "no_show_block_days" SMALLINT NOT NULL DEFAULT 7,
    "exam_periods" JSONB NOT NULL DEFAULT '[]',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "library_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "library_reservations" (
    "id" UUID NOT NULL,
    "resource_id" UUID NOT NULL,
    "unit_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "starts_at" TIMESTAMPTZ(3) NOT NULL,
    "ends_at" TIMESTAMPTZ(3) NOT NULL,
    "status" "LibraryReservationStatus" NOT NULL DEFAULT 'BOOKED',
    "code" TEXT NOT NULL,
    "idempotency_key" TEXT,
    "checked_in_at" TIMESTAMPTZ(3),
    "checkin_method" "CheckinMethod",
    "checkin_staff_id" UUID,
    "released_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "library_reservations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "library_resources_unit_id_name_key" ON "library_resources"("unit_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "library_rules_unit_id_key" ON "library_rules"("unit_id");

-- CreateIndex
CREATE INDEX "library_reservations_unit_id_starts_at_idx" ON "library_reservations"("unit_id", "starts_at");

-- CreateIndex
CREATE INDEX "library_reservations_user_id_starts_at_idx" ON "library_reservations"("user_id", "starts_at");

-- CreateIndex
CREATE INDEX "library_reservations_status_starts_at_idx" ON "library_reservations"("status", "starts_at");

-- CreateIndex
CREATE UNIQUE INDEX "library_reservations_user_id_idempotency_key_key" ON "library_reservations"("user_id", "idempotency_key");

-- AddForeignKey
ALTER TABLE "library_resources" ADD CONSTRAINT "library_resources_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "library_rules" ADD CONSTRAINT "library_rules_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "units"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "library_reservations" ADD CONSTRAINT "library_reservations_resource_id_fkey" FOREIGN KEY ("resource_id") REFERENCES "library_resources"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "library_reservations" ADD CONSTRAINT "library_reservations_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Hand-written (docs/KARARLAR.md K-033): a resource can never hold two overlapping active
-- reservations, whatever the application does.
CREATE EXTENSION IF NOT EXISTS btree_gist;
ALTER TABLE "library_reservations" ADD CONSTRAINT "library_reservations_no_overlap"
  EXCLUDE USING gist ("resource_id" WITH =, tstzrange("starts_at", "ends_at") WITH &&)
  WHERE ("status" IN ('BOOKED', 'CHECKED_IN'));
ALTER TABLE "library_reservations" ADD CONSTRAINT "library_reservations_time_order" CHECK ("ends_at" > "starts_at");
ALTER TABLE "library_rules" ADD CONSTRAINT "library_rules_valid" CHECK (
  "open_minute" >= 0 AND "close_minute" <= 1440 AND "open_minute" < "close_minute"
  AND "slot_granularity_min" > 0 AND "max_block_minutes" >= "slot_granularity_min"
  AND "max_minutes_per_day" >= "slot_granularity_min" AND "book_ahead_days" >= 0
  AND "checkin_early_minutes" >= 0 AND "checkin_grace_minutes" > 0);

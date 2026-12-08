-- CreateEnum
CREATE TYPE "LibraryEventStatus" AS ENUM ('ACTIVE', 'CANCELLED');

-- CreateEnum
CREATE TYPE "LibraryEventRegistrationStatus" AS ENUM ('REGISTERED', 'WAITLISTED', 'CANCELLED', 'ATTENDED', 'NO_SHOW', 'EVENT_CANCELLED', 'EXPIRED');

-- CreateTable
CREATE TABLE "library_events" (
    "id" UUID NOT NULL,
    "unit_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "place" TEXT,
    "audience_note" TEXT,
    "starts_at" TIMESTAMPTZ(3) NOT NULL,
    "ends_at" TIMESTAMPTZ(3) NOT NULL,
    "capacity" SMALLINT NOT NULL,
    "waitlist_capacity" SMALLINT NOT NULL DEFAULT 10,
    "max_seats_per_registration" SMALLINT NOT NULL DEFAULT 1,
    "registration_opens_at" TIMESTAMPTZ(3),
    "status" "LibraryEventStatus" NOT NULL DEFAULT 'ACTIVE',
    "cancel_reason" TEXT,
    "created_by_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "library_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "library_event_registrations" (
    "id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "status" "LibraryEventRegistrationStatus" NOT NULL,
    "seats" SMALLINT NOT NULL DEFAULT 1,
    "code" TEXT NOT NULL,
    "idempotency_key" TEXT,
    "promoted_at" TIMESTAMPTZ(3),
    "cancelled_at" TIMESTAMPTZ(3),
    "checked_in_at" TIMESTAMPTZ(3),
    "checkin_staff_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "library_event_registrations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "library_events_unit_id_starts_at_idx" ON "library_events"("unit_id", "starts_at");

-- CreateIndex
CREATE INDEX "library_event_registrations_event_id_status_created_at_idx" ON "library_event_registrations"("event_id", "status", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "library_event_registrations_user_id_idempotency_key_key" ON "library_event_registrations"("user_id", "idempotency_key");

-- AddForeignKey
ALTER TABLE "library_events" ADD CONSTRAINT "library_events_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "library_event_registrations" ADD CONSTRAINT "library_event_registrations_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "library_events"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "library_event_registrations" ADD CONSTRAINT "library_event_registrations_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- One active (registered or waiting) registration per person per event (K-037).
CREATE UNIQUE INDEX "library_event_registrations_one_active_per_user"
    ON "library_event_registrations"("event_id", "user_id")
    WHERE "status" IN ('REGISTERED', 'WAITLISTED');

ALTER TABLE "library_events" ADD CONSTRAINT "library_events_capacity_check"
    CHECK ("capacity" > 0 AND "waitlist_capacity" >= 0 AND "max_seats_per_registration" >= 1 AND "ends_at" > "starts_at");
ALTER TABLE "library_event_registrations" ADD CONSTRAINT "library_event_registrations_seats_check" CHECK ("seats" >= 1);

-- CreateEnum
CREATE TYPE "EventCategory" AS ENUM ('CONCERT', 'FESTIVAL', 'CULTURE_ART', 'THEATRE_CINEMA', 'SPORTS', 'CHILDREN', 'EDUCATION', 'RELIGIOUS_NATIONAL_DAY', 'OTHER');

-- CreateTable
CREATE TABLE "events" (
    "id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" "EventCategory" NOT NULL,
    "venue_name" TEXT NOT NULL,
    "address" TEXT,
    "lat" DOUBLE PRECISION,
    "lng" DOUBLE PRECISION,
    "neighborhood_id" UUID,
    "starts_at" TIMESTAMPTZ(3) NOT NULL,
    "ends_at" TIMESTAMPTZ(3),
    "organizer" TEXT NOT NULL,
    "is_free" BOOLEAN NOT NULL DEFAULT true,
    "price_note" TEXT,
    "contact_phone" TEXT,
    "external_url" TEXT,
    "source" TEXT NOT NULL,
    "published_at" TIMESTAMPTZ(3),
    "cancelled_at" TIMESTAMPTZ(3),
    "cancel_reason" TEXT,
    "created_by_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "event_reminders" (
    "id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "minutes_before" INTEGER NOT NULL,
    "remind_at" TIMESTAMPTZ(3) NOT NULL,
    "sent_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "event_reminders_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "events_starts_at_idx" ON "events"("starts_at");

-- CreateIndex
CREATE INDEX "event_reminders_remind_at_idx" ON "event_reminders"("remind_at");

-- CreateIndex
CREATE INDEX "event_reminders_user_id_idx" ON "event_reminders"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "event_reminders_event_id_user_id_key" ON "event_reminders"("event_id", "user_id");

-- AddForeignKey
ALTER TABLE "events" ADD CONSTRAINT "events_neighborhood_id_fkey" FOREIGN KEY ("neighborhood_id") REFERENCES "neighborhoods"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "event_reminders" ADD CONSTRAINT "event_reminders_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "event_reminders" ADD CONSTRAINT "event_reminders_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Guard rails the API also checks (K-083).
ALTER TABLE "events" ADD CONSTRAINT "events_time_order_chk" CHECK ("ends_at" IS NULL OR "ends_at" > "starts_at");
ALTER TABLE "events" ADD CONSTRAINT "events_geo_pair_chk" CHECK (("lat" IS NULL) = ("lng" IS NULL));
ALTER TABLE "events" ADD CONSTRAINT "events_cancel_reason_chk" CHECK ("cancelled_at" IS NULL OR "cancel_reason" IS NOT NULL);
ALTER TABLE "event_reminders" ADD CONSTRAINT "event_reminders_minutes_chk" CHECK ("minutes_before" > 0);

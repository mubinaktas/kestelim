-- CreateEnum
CREATE TYPE "PushCampaignStatus" AS ENUM ('SCHEDULED', 'SENDING', 'SENT', 'CANCELLED', 'FAILED');

-- CreateEnum
CREATE TYPE "PushAudience" AS ENUM ('ALL', 'NEIGHBORHOODS', 'USERS', 'UNIT_APPOINTMENTS');

-- CreateEnum
CREATE TYPE "PushCategory" AS ENUM ('ANNOUNCEMENT', 'OUTAGE', 'EVENT', 'MARKET_DAY', 'PHARMACY', 'APPOINTMENT', 'EMERGENCY');

-- CreateTable
CREATE TABLE "push_campaigns" (
    "id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "category" "PushCategory" NOT NULL,
    "audience" "PushAudience" NOT NULL,
    "neighborhood_ids" UUID[] DEFAULT ARRAY[]::UUID[],
    "user_ids" UUID[] DEFAULT ARRAY[]::UUID[],
    "unit_id" UUID,
    "window_from" TIMESTAMPTZ(3),
    "window_to" TIMESTAMPTZ(3),
    "link_type" TEXT,
    "link_id" UUID,
    "status" "PushCampaignStatus" NOT NULL DEFAULT 'SCHEDULED',
    "scheduled_at" TIMESTAMPTZ(3) NOT NULL,
    "started_at" TIMESTAMPTZ(3),
    "finished_at" TIMESTAMPTZ(3),
    "cancelled_at" TIMESTAMPTZ(3),
    "heartbeat_at" TIMESTAMPTZ(3),
    "cursor" UUID,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "last_error" TEXT,
    "created_by_id" UUID,
    "cancelled_by_id" UUID,
    "users_targeted" INTEGER NOT NULL DEFAULT 0,
    "users_opted_out" INTEGER NOT NULL DEFAULT 0,
    "users_no_device" INTEGER NOT NULL DEFAULT 0,
    "devices_targeted" INTEGER NOT NULL DEFAULT 0,
    "sent" INTEGER NOT NULL DEFAULT 0,
    "invalid_tokens" INTEGER NOT NULL DEFAULT 0,
    "batches" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "push_campaigns_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "push_campaigns_status_scheduled_at_idx" ON "push_campaigns"("status", "scheduled_at");

-- CreateIndex
CREATE INDEX "push_campaigns_unit_id_created_at_idx" ON "push_campaigns"("unit_id", "created_at");

-- AddForeignKey
ALTER TABLE "push_campaigns" ADD CONSTRAINT "push_campaigns_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "units"("id") ON DELETE SET NULL ON UPDATE CASCADE;


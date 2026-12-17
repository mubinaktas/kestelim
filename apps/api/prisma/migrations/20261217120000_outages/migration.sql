-- CreateEnum
CREATE TYPE "OutageUtility" AS ENUM ('WATER', 'ELECTRICITY', 'NATURAL_GAS', 'ROAD', 'OTHER');

-- CreateTable
CREATE TABLE "outages" (
    "id" UUID NOT NULL,
    "utility" "OutageUtility" NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "provider_phone" TEXT,
    "neighborhood_ids" UUID[] DEFAULT ARRAY[]::UUID[],
    "affected_area" TEXT,
    "starts_at" TIMESTAMPTZ(3) NOT NULL,
    "ends_at" TIMESTAMPTZ(3),
    "resolved_at" TIMESTAMPTZ(3),
    "source" TEXT NOT NULL,
    "urgent" BOOLEAN NOT NULL DEFAULT false,
    "push_requested_at" TIMESTAMPTZ(3),
    "push_sent_at" TIMESTAMPTZ(3),
    "push_recipients" INTEGER,
    "created_by_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "outages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "outages_starts_at_idx" ON "outages"("starts_at");


-- Guard rails the API also checks (K-086).
ALTER TABLE "outages" ADD CONSTRAINT "outages_time_order_chk" CHECK ("ends_at" IS NULL OR "ends_at" > "starts_at");

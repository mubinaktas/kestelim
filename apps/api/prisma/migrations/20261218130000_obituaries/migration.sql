-- CreateEnum
CREATE TYPE "ObituaryStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'WITHDRAWN');

-- CreateTable
CREATE TABLE "obituary_notices" (
    "id" UUID NOT NULL,
    "deceased_name" TEXT NOT NULL,
    "birth_year" SMALLINT,
    "neighborhood_id" UUID,
    "message" TEXT,
    "funeral_at" TIMESTAMPTZ(3),
    "funeral_place" TEXT,
    "burial_place" TEXT,
    "condolence_place" TEXT,
    "family_consent_note" TEXT NOT NULL,
    "family_consent_on" DATE NOT NULL,
    "status" "ObituaryStatus" NOT NULL DEFAULT 'DRAFT',
    "published_at" TIMESTAMPTZ(3),
    "expires_at" TIMESTAMPTZ(3),
    "published_by_id" UUID,
    "withdrawn_at" TIMESTAMPTZ(3),
    "withdraw_reason" TEXT,
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "obituary_notices_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "obituary_notices_status_expires_at_idx" ON "obituary_notices"("status", "expires_at");


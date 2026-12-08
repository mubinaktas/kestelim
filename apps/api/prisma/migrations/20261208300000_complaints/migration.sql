-- CreateEnum
CREATE TYPE "ComplaintKind" AS ENUM ('COMPLAINT', 'REQUEST', 'SUGGESTION');

-- CreateEnum
CREATE TYPE "ComplaintStatus" AS ENUM ('RECEIVED', 'TRIAGED', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REJECTED', 'REOPENED');

-- CreateEnum
CREATE TYPE "ComplaintPriority" AS ENUM ('LOW', 'NORMAL', 'HIGH', 'URGENT');

-- CreateEnum
CREATE TYPE "ModerationStatus" AS ENUM ('CLEAN', 'FLAGGED', 'APPROVED', 'HIDDEN');

-- CreateEnum
CREATE TYPE "ComplaintEventType" AS ENUM ('CREATED', 'ASSIGNED', 'STATUS_CHANGED', 'COMMENT', 'ESCALATED', 'REOPENED', 'RATED', 'MERGED', 'MEDIA_ADDED', 'MODERATED', 'SUPPORTED', 'PRIORITY_CHANGED');

-- CreateEnum
CREATE TYPE "MediaScanStatus" AS ENUM ('PENDING', 'CLEAN', 'INFECTED', 'FAILED');

-- CreateEnum
CREATE TYPE "ComplaintMediaKind" AS ENUM ('CITIZEN', 'BEFORE', 'AFTER');

-- CreateTable
CREATE TABLE "complaint_categories" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "icon" TEXT,
    "default_unit_id" UUID,
    "sla_hours" INTEGER NOT NULL DEFAULT 72,
    "accepts_submissions" BOOLEAN NOT NULL DEFAULT true,
    "redirect_agency" TEXT,
    "redirect_phone" TEXT,
    "redirect_note" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "source" TEXT,
    "source_checked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "complaint_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "complaints" (
    "id" UUID NOT NULL,
    "tracking_no" TEXT NOT NULL,
    "user_id" UUID,
    "kind" "ComplaintKind" NOT NULL DEFAULT 'COMPLAINT',
    "category_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "status" "ComplaintStatus" NOT NULL DEFAULT 'RECEIVED',
    "priority" "ComplaintPriority" NOT NULL DEFAULT 'NORMAL',
    "unit_id" UUID,
    "assignee_id" UUID,
    "neighborhood_id" UUID,
    "lat" DOUBLE PRECISION,
    "lng" DOUBLE PRECISION,
    "address_text" TEXT,
    "is_public" BOOLEAN NOT NULL DEFAULT false,
    "moderation_status" "ModerationStatus" NOT NULL DEFAULT 'CLEAN',
    "moderation_reasons" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "sla_due_at" TIMESTAMPTZ(3) NOT NULL,
    "escalation_level" SMALLINT NOT NULL DEFAULT 0,
    "reopen_count" SMALLINT NOT NULL DEFAULT 0,
    "support_count" INTEGER NOT NULL DEFAULT 0,
    "resolved_at" TIMESTAMPTZ(3),
    "closed_at" TIMESTAMPTZ(3),
    "satisfaction_score" SMALLINT,
    "satisfaction_note" TEXT,
    "duplicate_of_id" UUID,
    "idempotency_key" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "complaints_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "complaint_sequences" (
    "year" INTEGER NOT NULL,
    "last_value" INTEGER NOT NULL DEFAULT 0,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "complaint_sequences_pkey" PRIMARY KEY ("year")
);

-- CreateTable
CREATE TABLE "complaint_events" (
    "id" UUID NOT NULL,
    "complaint_id" UUID NOT NULL,
    "actor_id" UUID,
    "type" "ComplaintEventType" NOT NULL,
    "payload" JSONB NOT NULL DEFAULT '{}',
    "visible_to_citizen" BOOLEAN NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "complaint_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "complaint_media" (
    "id" UUID NOT NULL,
    "complaint_id" UUID NOT NULL,
    "kind" "ComplaintMediaKind" NOT NULL DEFAULT 'CITIZEN',
    "file_key" TEXT NOT NULL,
    "thumb_key" TEXT,
    "mime" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "scan_status" "MediaScanStatus" NOT NULL DEFAULT 'PENDING',
    "uploaded_by" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "complaint_media_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "complaint_supports" (
    "id" UUID NOT NULL,
    "complaint_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "complaint_supports_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "complaint_categories_slug_key" ON "complaint_categories"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "complaints_tracking_no_key" ON "complaints"("tracking_no");

-- CreateIndex
CREATE INDEX "complaints_user_id_created_at_idx" ON "complaints"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "complaints_unit_id_status_idx" ON "complaints"("unit_id", "status");

-- CreateIndex
CREATE INDEX "complaints_status_sla_due_at_idx" ON "complaints"("status", "sla_due_at");

-- CreateIndex
CREATE INDEX "complaints_category_id_created_at_idx" ON "complaints"("category_id", "created_at");

-- CreateIndex
CREATE INDEX "complaints_moderation_status_idx" ON "complaints"("moderation_status");

-- CreateIndex
CREATE UNIQUE INDEX "complaints_user_id_idempotency_key_key" ON "complaints"("user_id", "idempotency_key");

-- CreateIndex
CREATE INDEX "complaint_events_complaint_id_created_at_idx" ON "complaint_events"("complaint_id", "created_at");

-- CreateIndex
CREATE INDEX "complaint_media_complaint_id_idx" ON "complaint_media"("complaint_id");

-- CreateIndex
CREATE UNIQUE INDEX "complaint_supports_complaint_id_user_id_key" ON "complaint_supports"("complaint_id", "user_id");

-- AddForeignKey
ALTER TABLE "complaint_categories" ADD CONSTRAINT "complaint_categories_default_unit_id_fkey" FOREIGN KEY ("default_unit_id") REFERENCES "units"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "complaints" ADD CONSTRAINT "complaints_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "complaints" ADD CONSTRAINT "complaints_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "complaint_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "complaints" ADD CONSTRAINT "complaints_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "units"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "complaints" ADD CONSTRAINT "complaints_neighborhood_id_fkey" FOREIGN KEY ("neighborhood_id") REFERENCES "neighborhoods"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "complaints" ADD CONSTRAINT "complaints_duplicate_of_id_fkey" FOREIGN KEY ("duplicate_of_id") REFERENCES "complaints"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "complaint_events" ADD CONSTRAINT "complaint_events_complaint_id_fkey" FOREIGN KEY ("complaint_id") REFERENCES "complaints"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "complaint_media" ADD CONSTRAINT "complaint_media_complaint_id_fkey" FOREIGN KEY ("complaint_id") REFERENCES "complaints"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "complaint_supports" ADD CONSTRAINT "complaint_supports_complaint_id_fkey" FOREIGN KEY ("complaint_id") REFERENCES "complaints"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "complaint_supports" ADD CONSTRAINT "complaint_supports_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Not expressible in the Prisma schema: keep ratings and tracking numbers well-formed.
ALTER TABLE "complaints" ADD CONSTRAINT "complaints_satisfaction_score_range"
  CHECK ("satisfaction_score" IS NULL OR "satisfaction_score" BETWEEN 1 AND 5);
ALTER TABLE "complaints" ADD CONSTRAINT "complaints_tracking_no_format"
  CHECK ("tracking_no" ~ '^KST-[0-9]{4}-[0-9]{6}$');

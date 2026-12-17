-- CreateEnum
CREATE TYPE "LostFoundKind" AS ENUM ('LOST', 'FOUND');

-- CreateEnum
CREATE TYPE "LostFoundCategory" AS ENUM ('PET', 'DOCUMENT', 'KEYS', 'PHONE', 'WALLET', 'BAG', 'JEWELRY', 'CLOTHING', 'OTHER');

-- CreateEnum
CREATE TYPE "LostFoundStatus" AS ENUM ('PENDING_REVIEW', 'PUBLISHED', 'REJECTED', 'CLOSED');

-- CreateEnum
CREATE TYPE "LostFoundCloseReason" AS ENUM ('RESOLVED', 'WITHDRAWN', 'EXPIRED', 'REMOVED');

-- CreateTable
CREATE TABLE "lost_found_posts" (
    "id" UUID NOT NULL,
    "user_id" UUID,
    "kind" "LostFoundKind" NOT NULL,
    "category" "LostFoundCategory" NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "neighborhood_id" UUID,
    "place_text" TEXT,
    "event_date" DATE NOT NULL,
    "contact_phone" TEXT,
    "status" "LostFoundStatus" NOT NULL,
    "moderation_reasons" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "rejection_reason" TEXT,
    "close_reason" "LostFoundCloseReason",
    "published_at" TIMESTAMPTZ(3),
    "closed_at" TIMESTAMPTZ(3),
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "reviewed_by_id" UUID,
    "idempotency_key" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "lost_found_posts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "community_media" (
    "id" UUID NOT NULL,
    "lost_found_post_id" UUID,
    "contest_entry_id" UUID,
    "file_key" TEXT NOT NULL,
    "thumb_key" TEXT,
    "mime" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "scan_status" "MediaScanStatus" NOT NULL DEFAULT 'PENDING',
    "scan_attempts" SMALLINT NOT NULL DEFAULT 0,
    "scanned_at" TIMESTAMPTZ(3),
    "uploaded_by" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "community_media_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "lost_found_posts_status_kind_published_at_idx" ON "lost_found_posts"("status", "kind", "published_at");

-- CreateIndex
CREATE INDEX "lost_found_posts_user_id_idx" ON "lost_found_posts"("user_id");

-- CreateIndex
CREATE INDEX "lost_found_posts_expires_at_idx" ON "lost_found_posts"("expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "lost_found_posts_user_id_idempotency_key_key" ON "lost_found_posts"("user_id", "idempotency_key");

-- CreateIndex
CREATE INDEX "community_media_lost_found_post_id_idx" ON "community_media"("lost_found_post_id");

-- CreateIndex
CREATE INDEX "community_media_contest_entry_id_idx" ON "community_media"("contest_entry_id");

-- CreateIndex
CREATE INDEX "community_media_scan_status_created_at_idx" ON "community_media"("scan_status", "created_at");

-- AddForeignKey
ALTER TABLE "community_media" ADD CONSTRAINT "community_media_lost_found_post_id_fkey" FOREIGN KEY ("lost_found_post_id") REFERENCES "lost_found_posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;


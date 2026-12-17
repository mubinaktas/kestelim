-- CreateEnum
CREATE TYPE "LostFoundReportReason" AS ENUM ('SPAM', 'SCAM', 'OFFENSIVE', 'PERSONAL_DATA', 'OTHER');

-- AlterTable
ALTER TABLE "lost_found_posts" ADD COLUMN     "open_report_count" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "lost_found_reports" (
    "id" UUID NOT NULL,
    "post_id" UUID NOT NULL,
    "user_id" UUID,
    "reason" "LostFoundReportReason" NOT NULL,
    "note" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewed_at" TIMESTAMPTZ(3),

    CONSTRAINT "lost_found_reports_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "lost_found_reports_user_id_created_at_idx" ON "lost_found_reports"("user_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "lost_found_reports_post_id_user_id_key" ON "lost_found_reports"("post_id", "user_id");

-- AddForeignKey
ALTER TABLE "lost_found_reports" ADD CONSTRAINT "lost_found_reports_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "lost_found_posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

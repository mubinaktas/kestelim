-- K-081: background virus scan + thumbnail for complaint photos.
ALTER TYPE "MediaScanStatus" ADD VALUE 'UNSCANNED';

ALTER TABLE "complaint_media" ADD COLUMN "scan_attempts" SMALLINT NOT NULL DEFAULT 0,
ADD COLUMN "scanned_at" TIMESTAMPTZ(3);

CREATE INDEX "complaint_media_scan_status_created_at_idx" ON "complaint_media"("scan_status", "created_at");

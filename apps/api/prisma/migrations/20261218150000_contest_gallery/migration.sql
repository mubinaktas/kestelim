-- AlterTable
ALTER TABLE "photo_contest_entries" ADD COLUMN     "gallery_consent_at" TIMESTAMPTZ(3);

-- AlterTable
ALTER TABLE "gallery_photos" ADD COLUMN     "contest_entry_id" UUID;

-- CreateIndex
CREATE UNIQUE INDEX "gallery_photos_contest_entry_id_key" ON "gallery_photos"("contest_entry_id");

-- AddForeignKey
ALTER TABLE "gallery_photos" ADD CONSTRAINT "gallery_photos_contest_entry_id_fkey" FOREIGN KEY ("contest_entry_id") REFERENCES "photo_contest_entries"("id") ON DELETE SET NULL ON UPDATE CASCADE;

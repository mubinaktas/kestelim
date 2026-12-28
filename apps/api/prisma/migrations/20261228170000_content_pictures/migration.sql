-- AlterEnum
ALTER TYPE "AppContentSection" ADD VALUE 'NEWS';
ALTER TYPE "AppContentSection" ADD VALUE 'PLAN';
ALTER TYPE "AppContentSection" ADD VALUE 'TENDER';
ALTER TYPE "AppContentSection" ADD VALUE 'VIDEO';
ALTER TYPE "AppContentSection" ADD VALUE 'PAGE';

-- AlterTable
ALTER TABLE "announcements" ADD COLUMN "image_url" TEXT;
ALTER TABLE "events" ADD COLUMN "image_url" TEXT;
ALTER TABLE "neighborhoods" ADD COLUMN "muhtar_photo_url" TEXT;
ALTER TABLE "pois" ADD COLUMN "image_url" TEXT;

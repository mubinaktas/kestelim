-- CreateEnum
CREATE TYPE "AppContentSection" AS ENUM ('ASK', 'LIFE', 'PLACE', 'SIGHT', 'TOUR', 'PHOTO', 'SUPPORT', 'COURSE', 'SPORT', 'JOB', 'HALL', 'PROJECT', 'ANIMAL', 'BUS', 'DAY', 'MANAGEMENT', 'MARTYR', 'FAQ');

-- CreateTable
CREATE TABLE "app_content_items" (
    "id" UUID NOT NULL,
    "key" TEXT,
    "section" "AppContentSection" NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "image_url" TEXT,
    "phone" TEXT,
    "links" TEXT,
    "keywords" TEXT,
    "place" TEXT,
    "starts_on" DATE,
    "ends_on" DATE,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "source" TEXT NOT NULL,
    "source_checked_on" DATE NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_by_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "app_content_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "app_content_items_key_key" ON "app_content_items"("key");

-- CreateIndex
CREATE INDEX "app_content_items_section_active_sort_order_idx" ON "app_content_items"("section", "active", "sort_order");

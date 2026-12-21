-- CreateEnum
CREATE TYPE "SiteItemKind" AS ENUM ('NEWS', 'ANNOUNCEMENT');

-- CreateTable
CREATE TABLE "site_items" (
    "id" UUID NOT NULL,
    "kind" "SiteItemKind" NOT NULL,
    "url" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT,
    "image_url" TEXT,
    "published_on" DATE NOT NULL,
    "source" TEXT NOT NULL,
    "fetched_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "site_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "site_items_url_key" ON "site_items"("url");

-- CreateIndex
CREATE INDEX "site_items_kind_published_on_idx" ON "site_items"("kind", "published_on");

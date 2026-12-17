-- CreateEnum
CREATE TYPE "PoiCategory" AS ENUM ('HOSPITAL', 'HEALTH_CENTER', 'SCHOOL', 'MOSQUE', 'PARK', 'PUBLIC_BUILDING', 'ASSEMBLY_AREA', 'LIBRARY', 'BUS_TERMINAL', 'OTHER');

-- CreateTable
CREATE TABLE "pois" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "category" "PoiCategory" NOT NULL,
    "address" TEXT,
    "lat" DOUBLE PRECISION NOT NULL,
    "lng" DOUBLE PRECISION NOT NULL,
    "phone" TEXT,
    "opening_hours" TEXT,
    "description" TEXT,
    "neighborhood_id" UUID,
    "source" TEXT NOT NULL,
    "source_checked_on" DATE NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_by_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "pois_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "pois_category_active_idx" ON "pois"("category", "active");

-- AddForeignKey
ALTER TABLE "pois" ADD CONSTRAINT "pois_neighborhood_id_fkey" FOREIGN KEY ("neighborhood_id") REFERENCES "neighborhoods"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Coordinates inside the rough Bursa box the API also checks (K-084).
ALTER TABLE "pois" ADD CONSTRAINT "pois_bursa_box_chk" CHECK ("lat" BETWEEN 39.5 AND 40.8 AND "lng" BETWEEN 28.0 AND 30.1);

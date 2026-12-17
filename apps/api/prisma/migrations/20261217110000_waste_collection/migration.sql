-- CreateEnum
CREATE TYPE "WasteType" AS ENUM ('HOUSEHOLD', 'RECYCLING', 'BULKY', 'GARDEN', 'STREET_CLEANING', 'OTHER');

-- CreateEnum
CREATE TYPE "WasteExceptionKind" AS ENUM ('CANCELLED', 'MOVED');

-- CreateTable
CREATE TABLE "waste_schedules" (
    "id" UUID NOT NULL,
    "neighborhood_id" UUID NOT NULL,
    "type" "WasteType" NOT NULL,
    "weekday" SMALLINT NOT NULL,
    "time_note" TEXT,
    "note" TEXT,
    "active_from" DATE NOT NULL,
    "active_to" DATE,
    "source" TEXT NOT NULL,
    "source_checked_on" DATE NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "waste_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "waste_exceptions" (
    "id" UUID NOT NULL,
    "neighborhood_id" UUID,
    "type" "WasteType",
    "date" DATE NOT NULL,
    "kind" "WasteExceptionKind" NOT NULL,
    "moved_to" DATE,
    "reason" TEXT NOT NULL,
    "created_by_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "waste_exceptions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "waste_schedules_neighborhood_id_idx" ON "waste_schedules"("neighborhood_id");

-- CreateIndex
CREATE INDEX "waste_exceptions_date_idx" ON "waste_exceptions"("date");

-- AddForeignKey
ALTER TABLE "waste_schedules" ADD CONSTRAINT "waste_schedules_neighborhood_id_fkey" FOREIGN KEY ("neighborhood_id") REFERENCES "neighborhoods"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "waste_exceptions" ADD CONSTRAINT "waste_exceptions_neighborhood_id_fkey" FOREIGN KEY ("neighborhood_id") REFERENCES "neighborhoods"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Guard rails the API also checks (K-085).
ALTER TABLE "waste_schedules" ADD CONSTRAINT "waste_schedules_weekday_chk" CHECK ("weekday" BETWEEN 0 AND 6);
ALTER TABLE "waste_schedules" ADD CONSTRAINT "waste_schedules_window_chk" CHECK ("active_to" IS NULL OR "active_to" >= "active_from");
ALTER TABLE "waste_exceptions" ADD CONSTRAINT "waste_exceptions_moved_chk" CHECK (("kind" = 'MOVED') = ("moved_to" IS NOT NULL) AND ("moved_to" IS NULL OR "moved_to" <> "date"));

-- District-wide announcements have no target neighborhoods. Without a default the column was NULL
-- when staff left it out, and the "district-wide or my neighborhood" filter (cardinality = 0) missed
-- them. Store an empty array instead, and fix rows written before this migration.

-- AlterTable
ALTER TABLE "announcements" ALTER COLUMN "target_neighborhood_ids" SET DEFAULT ARRAY[]::UUID[];

UPDATE "announcements" SET "target_neighborhood_ids" = ARRAY[]::UUID[] WHERE "target_neighborhood_ids" IS NULL;

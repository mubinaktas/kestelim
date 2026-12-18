-- Indexes from the EXPLAIN review on a year of synthetic data (docs/SORGU-INCELEMESI.md, K-111).
-- pg_trgm is a trusted extension (PostgreSQL 13+): the database owner may create it.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- DropIndex (replaced by the (slot_id, status) index below; slot_id lookups use its prefix)
DROP INDEX "appointments_slot_id_idx";

-- CreateIndex
CREATE INDEX "appointments_slot_id_status_idx" ON "appointments"("slot_id", "status");

-- CreateIndex
CREATE INDEX "complaints_sla_due_at_id_idx" ON "complaints"("sla_due_at", "id");

-- CreateIndex
CREATE INDEX "complaints_created_at_idx" ON "complaints"("created_at");

-- CreateIndex
CREATE INDEX "complaints_title_trgm_idx" ON "complaints" USING GIN ("title" gin_trgm_ops);

-- Partial index (not expressible in the Prisma schema; Prisma leaves partial indexes alone): dashboard satisfaction average.
CREATE INDEX "complaints_resolved_at_rated_idx" ON "complaints"("resolved_at") WHERE "satisfaction_score" IS NOT NULL;

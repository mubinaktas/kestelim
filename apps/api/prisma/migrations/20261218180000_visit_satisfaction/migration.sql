-- Visit satisfaction for appointments and library reservations (K-115). Score only, no free text.
ALTER TABLE "appointments" ADD COLUMN "satisfaction_score" SMALLINT, ADD COLUMN "rated_at" TIMESTAMPTZ(3);
ALTER TABLE "library_reservations" ADD COLUMN "satisfaction_score" SMALLINT, ADD COLUMN "rated_at" TIMESTAMPTZ(3);
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_satisfaction_score_range" CHECK ("satisfaction_score" BETWEEN 1 AND 5);
ALTER TABLE "library_reservations" ADD CONSTRAINT "library_reservations_satisfaction_score_range" CHECK ("satisfaction_score" BETWEEN 1 AND 5);

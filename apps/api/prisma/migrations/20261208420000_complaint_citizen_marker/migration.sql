-- K-082: in-app "new update" mark on the citizen's complaints.
ALTER TABLE "complaints" ADD COLUMN "citizen_update_at" TIMESTAMPTZ(3),
ADD COLUMN "citizen_seen_at" TIMESTAMPTZ(3);

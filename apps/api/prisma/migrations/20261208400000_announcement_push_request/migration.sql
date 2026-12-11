-- K-080: staff can ask for a push when an announcement is published; the notification centre sends it.
ALTER TABLE "announcements" ADD COLUMN "push_requested_at" TIMESTAMPTZ(3);

CREATE INDEX "announcements_push_requested_at_idx" ON "announcements"("push_requested_at");

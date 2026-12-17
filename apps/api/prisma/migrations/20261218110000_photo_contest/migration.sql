-- CreateEnum
CREATE TYPE "ContestEntryStatus" AS ENUM ('PENDING_REVIEW', 'APPROVED', 'REJECTED', 'WITHDRAWN');

-- CreateTable
CREATE TABLE "photo_contests" (
    "id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "submissions_open_at" TIMESTAMPTZ(3) NOT NULL,
    "submissions_close_at" TIMESTAMPTZ(3) NOT NULL,
    "voting_opens_at" TIMESTAMPTZ(3) NOT NULL,
    "voting_closes_at" TIMESTAMPTZ(3) NOT NULL,
    "max_entries_per_user" SMALLINT NOT NULL DEFAULT 3,
    "published_at" TIMESTAMPTZ(3),
    "results_published_at" TIMESTAMPTZ(3),
    "created_by_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "photo_contests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "photo_contest_entries" (
    "id" UUID NOT NULL,
    "contest_id" UUID NOT NULL,
    "user_id" UUID,
    "title" TEXT NOT NULL,
    "caption" TEXT,
    "location_name" TEXT,
    "photographer_name" TEXT NOT NULL,
    "rights_consent_at" TIMESTAMPTZ(3) NOT NULL,
    "status" "ContestEntryStatus" NOT NULL DEFAULT 'PENDING_REVIEW',
    "rejection_reason" TEXT,
    "reviewed_by_id" UUID,
    "idempotency_key" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "photo_contest_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "photo_contest_votes" (
    "id" UUID NOT NULL,
    "contest_id" UUID NOT NULL,
    "entry_id" UUID NOT NULL,
    "user_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "photo_contest_votes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "photo_contests_published_at_voting_closes_at_idx" ON "photo_contests"("published_at", "voting_closes_at");

-- CreateIndex
CREATE INDEX "photo_contest_entries_contest_id_status_idx" ON "photo_contest_entries"("contest_id", "status");

-- CreateIndex
CREATE INDEX "photo_contest_entries_user_id_idx" ON "photo_contest_entries"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "photo_contest_entries_user_id_idempotency_key_key" ON "photo_contest_entries"("user_id", "idempotency_key");

-- CreateIndex
CREATE INDEX "photo_contest_votes_entry_id_idx" ON "photo_contest_votes"("entry_id");

-- CreateIndex
CREATE UNIQUE INDEX "photo_contest_votes_contest_id_user_id_key" ON "photo_contest_votes"("contest_id", "user_id");

-- AddForeignKey
ALTER TABLE "community_media" ADD CONSTRAINT "community_media_contest_entry_id_fkey" FOREIGN KEY ("contest_entry_id") REFERENCES "photo_contest_entries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "photo_contest_entries" ADD CONSTRAINT "photo_contest_entries_contest_id_fkey" FOREIGN KEY ("contest_id") REFERENCES "photo_contests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "photo_contest_votes" ADD CONSTRAINT "photo_contest_votes_contest_id_fkey" FOREIGN KEY ("contest_id") REFERENCES "photo_contests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "photo_contest_votes" ADD CONSTRAINT "photo_contest_votes_entry_id_fkey" FOREIGN KEY ("entry_id") REFERENCES "photo_contest_entries"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Every community photo belongs to exactly one thing (lost & found post or contest entry).
ALTER TABLE "community_media" ADD CONSTRAINT "community_media_one_owner_chk" CHECK (num_nonnulls("lost_found_post_id", "contest_entry_id") = 1);

-- Contest phases are ordered: submissions, then voting.
ALTER TABLE "photo_contests" ADD CONSTRAINT "photo_contests_phase_order_chk" CHECK (
  "submissions_open_at" < "submissions_close_at" AND "submissions_close_at" <= "voting_opens_at" AND "voting_opens_at" < "voting_closes_at"
);

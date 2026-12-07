-- CreateEnum
CREATE TYPE "ComplaintChannel" AS ENUM ('APP', 'PHONE', 'WALK_IN');

-- AlterTable
ALTER TABLE "complaints" ADD COLUMN     "channel" "ComplaintChannel" NOT NULL DEFAULT 'APP',
ADD COLUMN     "contact_name" TEXT,
ADD COLUMN     "contact_phone" TEXT,
ADD COLUMN     "entered_by_id" UUID;

-- CreateIndex
CREATE UNIQUE INDEX "complaints_entered_by_id_idempotency_key_key" ON "complaints"("entered_by_id", "idempotency_key");

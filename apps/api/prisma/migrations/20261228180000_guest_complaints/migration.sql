-- AlterTable
ALTER TABLE "complaints" ADD COLUMN "guest_key" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "complaints_guest_key_key" ON "complaints"("guest_key");

-- Staff panel sign-in (docs/KARARLAR.md K-020): e-mail + password + mandatory TOTP, separate session scope.
-- CreateEnum
CREATE TYPE "TokenScope" AS ENUM ('CITIZEN', 'STAFF');

-- AlterTable
ALTER TABLE "users" ALTER COLUMN "phone_e164" DROP NOT NULL;

-- AlterTable
ALTER TABLE "refresh_tokens" ADD COLUMN     "scope" "TokenScope" NOT NULL DEFAULT 'CITIZEN';

-- CreateTable
CREATE TABLE "staff_credentials" (
    "user_id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT,
    "totp_secret_enc" TEXT,
    "totp_enabled_at" TIMESTAMPTZ(3),
    "totp_last_step" INTEGER,
    "failed_attempts" INTEGER NOT NULL DEFAULT 0,
    "locked_until" TIMESTAMPTZ(3),
    "enroll_token_hash" TEXT,
    "enroll_expires_at" TIMESTAMPTZ(3),
    "password_changed_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "staff_credentials_pkey" PRIMARY KEY ("user_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "staff_credentials_email_key" ON "staff_credentials"("email");

-- CreateIndex
CREATE UNIQUE INDEX "staff_credentials_enroll_token_hash_key" ON "staff_credentials"("enroll_token_hash");

-- AddForeignKey
ALTER TABLE "staff_credentials" ADD CONSTRAINT "staff_credentials_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;


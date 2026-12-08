-- CreateEnum
CREATE TYPE "SessionAudience" AS ENUM ('CITIZEN', 'STAFF');

-- AlterTable
ALTER TABLE "refresh_tokens" ADD COLUMN     "audience" "SessionAudience" NOT NULL DEFAULT 'CITIZEN';

-- CreateTable
CREATE TABLE "staff_credentials" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "password_changed_at" TIMESTAMPTZ(3) NOT NULL,
    "totp_secret_enc" TEXT,
    "totp_enabled_at" TIMESTAMPTZ(3),
    "totp_last_step" BIGINT,
    "failed_attempts" INTEGER NOT NULL DEFAULT 0,
    "locked_until" TIMESTAMPTZ(3),
    "last_login_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "staff_credentials_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "staff_recovery_codes" (
    "id" UUID NOT NULL,
    "credential_id" UUID NOT NULL,
    "code_hash" TEXT NOT NULL,
    "used_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "staff_recovery_codes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "staff_credentials_user_id_key" ON "staff_credentials"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "staff_credentials_email_key" ON "staff_credentials"("email");

-- CreateIndex
CREATE UNIQUE INDEX "staff_recovery_codes_credential_id_code_hash_key" ON "staff_recovery_codes"("credential_id", "code_hash");

-- AddForeignKey
ALTER TABLE "staff_credentials" ADD CONSTRAINT "staff_credentials_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_recovery_codes" ADD CONSTRAINT "staff_recovery_codes_credential_id_fkey" FOREIGN KEY ("credential_id") REFERENCES "staff_credentials"("id") ON DELETE CASCADE ON UPDATE CASCADE;

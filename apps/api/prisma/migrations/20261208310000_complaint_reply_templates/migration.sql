-- CreateTable
CREATE TABLE "complaint_reply_templates" (
    "id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "unit_id" UUID,
    "category_id" UUID,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "complaint_reply_templates_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "complaint_reply_templates_unit_id_active_idx" ON "complaint_reply_templates"("unit_id", "active");

-- AddForeignKey
ALTER TABLE "complaint_reply_templates" ADD CONSTRAINT "complaint_reply_templates_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "units"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "complaint_reply_templates" ADD CONSTRAINT "complaint_reply_templates_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "complaint_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

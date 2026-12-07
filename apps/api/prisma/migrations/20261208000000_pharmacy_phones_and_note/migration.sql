-- Bursa Eczacı Odası lists up to two phone numbers per pharmacy and directions next to the
-- address ("(… ASM KARŞISI)"). Keep any existing single phone while switching to a list.
ALTER TABLE "pharmacies" ADD COLUMN "address_note" TEXT,
ADD COLUMN "phones" TEXT[] DEFAULT ARRAY[]::TEXT[];

UPDATE "pharmacies" SET "phones" = ARRAY["phone"] WHERE "phone" IS NOT NULL;

ALTER TABLE "pharmacies" DROP COLUMN "phone";

-- KESTELİM OWASP ZAP fixture (docs/GUVENLIK-TARAMASI.md, K-123). LOCAL / THROWAWAY DATABASES ONLY.
-- Creates one [ZAP] citizen and one [ZAP] ADMIN with deterministic ids so token.mjs can sign access
-- tokens for them. The active scan writes junk through every route: never point it at real data.
--   psql "$ZAP_DATABASE_URL" -f seed-zap.sql
\set ON_ERROR_STOP on
BEGIN;
DO $$ BEGIN
  IF current_database() !~ '(zap|test)' THEN
    RAISE EXCEPTION 'refusing to seed ZAP data into database %', current_database();
  END IF;
END $$;

INSERT INTO users (id, phone_e164, full_name, role, kvkk_consent_at, kvkk_version, updated_at)
VALUES
  ('00000000-0000-4000-8000-0000000a0001', '+905390000901', '[ZAP] Vatandaş', 'CITIZEN', now(), 'zap', now()),
  ('00000000-0000-4000-8000-0000000a0002', NULL,            '[ZAP] Yönetici', 'ADMIN',   NULL,  NULL,  now())
ON CONFLICT (id) DO UPDATE SET status = 'ACTIVE', deleted_at = NULL, role = EXCLUDED.role;
COMMIT;

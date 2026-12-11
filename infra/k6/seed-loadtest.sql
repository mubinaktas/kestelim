-- KESTELİM load-test fixture (docs/YUK-TESTI.md). LOCAL / THROWAWAY DATABASES ONLY.
-- Creates [YÜK TESTİ]-labelled citizens, one unit, one service and a few slots with deterministic ids
-- so k6 can sign tokens for them. Never run against staging or production (CLAUDE.md §0.2).
--   psql "$LOADTEST_DATABASE_URL" -v users=1000 -v capacity=20 -f seed-loadtest.sql
\set ON_ERROR_STOP on
BEGIN;
DO $$ BEGIN
  IF current_database() !~ '(load|test|k6)' THEN
    RAISE EXCEPTION 'refusing to seed load-test data into database %', current_database();
  END IF;
END $$;

INSERT INTO units (id, name, updated_at)
VALUES ('00000000-0000-4000-8000-00000000a001', '[YÜK TESTİ] Birim', now())
ON CONFLICT (id) DO NOTHING;

INSERT INTO services (id, unit_id, name, duration_minutes, required_documents, updated_at)
VALUES ('00000000-0000-4000-8000-00000000b001', '00000000-0000-4000-8000-00000000a001', '[YÜK TESTİ] Hizmet', 20, '{}', now())
ON CONFLICT (id) DO NOTHING;

-- Contested slot: everyone races for it (capacity :capacity). Starts in 2 days, 10:00 Istanbul.
INSERT INTO appointment_slots (id, service_id, starts_at, ends_at, capacity, updated_at)
VALUES (
  '00000000-0000-4000-8000-00000000c001',
  '00000000-0000-4000-8000-00000000b001',
  (date_trunc('day', now() AT TIME ZONE 'Europe/Istanbul') + interval '2 days 10 hours') AT TIME ZONE 'Europe/Istanbul',
  (date_trunc('day', now() AT TIME ZONE 'Europe/Istanbul') + interval '2 days 10 hours 20 minutes') AT TIME ZONE 'Europe/Istanbul',
  :capacity,
  now()
)
ON CONFLICT (id) DO UPDATE SET booked_count = 0, status = 'OPEN', capacity = EXCLUDED.capacity;
DELETE FROM appointments WHERE slot_id = '00000000-0000-4000-8000-00000000c001';

INSERT INTO users (id, phone_e164, full_name, kvkk_consent_at, kvkk_version, updated_at)
SELECT ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid,
       '+90539' || lpad(n::text, 7, '0'),
       '[YÜK TESTİ] Kullanıcı ' || n,
       now(), 'loadtest', now()
FROM generate_series(1, :users) AS n
ON CONFLICT (id) DO NOTHING;
COMMIT;

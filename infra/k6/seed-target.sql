-- KESTELİM target-scale load-test fixture (docs/YUK-TESTI.md §5, K-124). LOCAL / THROWAWAY DATABASES ONLY.
-- [YÜK TESTİ] citizens (same ids as seed-loadtest.sql) + one service with many future slots, so
-- booking-open.js can model the "appointments open at 09:00" rush over realistic slot counts.
--   psql "$LOADTEST_DATABASE_URL" -v users=3000 -v slots=300 -v capacity=5 -f seed-target.sql
-- Re-running resets the target service's bookings (other data is untouched).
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
VALUES ('00000000-0000-4000-8000-00000000b002', '00000000-0000-4000-8000-00000000a001', '[YÜK TESTİ] Açılış hizmeti', 20, '{}', now())
ON CONFLICT (id) DO NOTHING;

DELETE FROM appointments WHERE service_id = '00000000-0000-4000-8000-00000000b002';

-- 16 slots a day (09:00–14:20, 20 min), from the day after tomorrow on, Istanbul time.
INSERT INTO appointment_slots (id, service_id, starts_at, ends_at, capacity, updated_at)
SELECT ('00000000-0000-4000-8000-0000d' || lpad(n::text, 7, '0'))::uuid,
       '00000000-0000-4000-8000-00000000b002',
       t, t + interval '20 minutes', :capacity, now()
FROM (
  SELECT n,
         ((date_trunc('day', now() AT TIME ZONE 'Europe/Istanbul')
           + make_interval(days => 2 + (n - 1) / 16, hours => 9, mins => ((n - 1) % 16) * 20))
          AT TIME ZONE 'Europe/Istanbul') AS t
  FROM generate_series(1, :slots) AS n
) s
ON CONFLICT (id) DO UPDATE SET booked_count = 0, status = 'OPEN', capacity = EXCLUDED.capacity;

INSERT INTO users (id, phone_e164, full_name, kvkk_consent_at, kvkk_version, updated_at)
SELECT ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid,
       '+90539' || lpad(n::text, 7, '0'),
       '[YÜK TESTİ] Kullanıcı ' || n,
       now(), 'loadtest', now()
FROM generate_series(1, :users) AS n
ON CONFLICT (id) DO NOTHING;
COMMIT;

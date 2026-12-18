-- KESTELİM: about one year of data at the target scale (CLAUDE.md §11: ~30 000 citizens) for EXPLAIN reviews
-- (docs/SORGU-INCELEMESI.md, K-111). Synthetic, "[HACİM]"-marked rows. LOCAL / THROWAWAY DATABASES ONLY.
--   psql "postgresql://…/kestelim_perf_test" -f infra/perf/seed-volume.sql
-- Then: VACUUM ANALYZE runs at the end so the planner sees real statistics.
\set ON_ERROR_STOP on
DO $$ BEGIN
  IF current_database() !~ '(perf|test)' THEN
    RAISE EXCEPTION 'refusing to seed volume data into database %', current_database();
  END IF;
END $$;
SELECT setseed(0.42);

BEGIN;
-- 40 neighborhoods, 20 units × 3 services, 12 complaint categories.
INSERT INTO neighborhoods (id, name, updated_at)
SELECT gen_random_uuid(), '[HACİM] Mahalle ' || n, now() FROM generate_series(1, 40) n;
INSERT INTO units (id, name, updated_at)
SELECT gen_random_uuid(), '[HACİM] Birim ' || n, now() FROM generate_series(1, 20) n;
INSERT INTO services (id, unit_id, name, duration_minutes, updated_at)
SELECT gen_random_uuid(), u.id, '[HACİM] Hizmet ' || u.name || ' ' || s, 20, now() FROM units u, generate_series(1, 3) s;
INSERT INTO complaint_categories (id, slug, name, default_unit_id, updated_at)
SELECT gen_random_uuid(), 'hacim-' || n, '[HACİM] Kategori ' || n, (SELECT id FROM units ORDER BY name OFFSET (n % 20) LIMIT 1), now()
FROM generate_series(1, 12) n;

-- 30 000 citizens (spread over neighborhoods), 1.2 devices each.
INSERT INTO users (id, phone_e164, full_name, neighborhood_id, kvkk_consent_at, kvkk_version, created_at, updated_at)
SELECT gen_random_uuid(), '+90538' || lpad(n::text, 7, '0'), '[HACİM] Kullanıcı ' || n,
       (SELECT id FROM neighborhoods ORDER BY name OFFSET (n % 40) LIMIT 1), now(), '1.0',
       now() - (random() * interval '365 days'), now()
FROM generate_series(1, 30000) n;
INSERT INTO devices (id, user_id, installation_id, platform, fcm_token, updated_at)
SELECT gen_random_uuid(), u.id, 'inst-' || md5(u.id::text || k), CASE WHEN k = 1 THEN 'ANDROID' ELSE 'IOS' END::"DevicePlatform",
       'fcm-' || md5(u.id::text || k || 'x'), now()
FROM users u, generate_series(1, 2) k WHERE k = 1 OR random() < 0.2;

-- A random citizen per row: an uncorrelated sub-select would be evaluated only once (InitPlan).
CREATE TEMP TABLE seed_users AS SELECT array_agg(id ORDER BY id) AS ids FROM users;
CREATE FUNCTION pg_temp.random_user() RETURNS uuid VOLATILE LANGUAGE sql AS
  'SELECT ids[1 + floor(random() * 30000)::int] FROM seed_users';

-- Refresh tokens: ~20 rotations per user over the year (one live per device).
INSERT INTO refresh_tokens (id, user_id, family_id, token_hash, expires_at, revoked_at, updated_at)
SELECT gen_random_uuid(), u.id, md5(u.id::text)::uuid, md5(u.id::text || r || random()),
       now() - interval '330 days' + r * interval '18 days', CASE WHEN r < 20 THEN now() - interval '340 days' + r * interval '18 days' END, now()
FROM users u, generate_series(1, 20) r;

-- Slots: every service, 16 a day, 270 days back and 90 ahead.
INSERT INTO appointment_slots (id, service_id, starts_at, ends_at, capacity, booked_count, updated_at)
SELECT gen_random_uuid(), s.id, t, t + interval '20 minutes', 2, 0, now()
FROM services s,
     LATERAL (SELECT (date_trunc('day', now() AT TIME ZONE 'Europe/Istanbul') + make_interval(days => d, hours => 9, mins => k * 20))
                     AT TIME ZONE 'Europe/Istanbul' AS t
              FROM generate_series(-270, 90) d, generate_series(0, 15) k) x;

-- ~1 booking per slot on 60 % of slots.
INSERT INTO appointments (id, user_id, slot_id, service_id, unit_id, status, code, created_at, updated_at)
SELECT gen_random_uuid(),
       pg_temp.random_user(),
       sl.id, sl.service_id, sv.unit_id,
       CASE WHEN sl.starts_at > now() THEN 'BOOKED' WHEN random() < 0.8 THEN 'COMPLETED' WHEN random() < 0.5 THEN 'NO_SHOW' ELSE 'CANCELLED_BY_USER' END::"AppointmentStatus",
       upper(substr(md5(sl.id::text), 1, 6)), sl.starts_at - interval '3 days', now()
FROM appointment_slots sl JOIN services sv ON sv.id = sl.service_id
WHERE random() < 0.6;
UPDATE appointment_slots s SET booked_count = 1 FROM appointments a WHERE a.slot_id = s.id AND a.status = 'BOOKED';

-- 50 000 complaints, 4 timeline events each.
INSERT INTO complaints (id, tracking_no, user_id, category_id, title, description, status, unit_id, neighborhood_id, lat, lng,
                        sla_due_at, created_at, updated_at)
SELECT gen_random_uuid(), 'KST-2025-' || lpad(n::text, 6, '0'),
       pg_temp.random_user(),
       c.id, '[HACİM] Başlık', '[HACİM] Açıklama', st::"ComplaintStatus", c.default_unit_id,
       (SELECT id FROM neighborhoods OFFSET (n % 40) LIMIT 1), 40.2 + random() / 20, 29.2 + random() / 20,
       now() - (random() * interval '365 days') + interval '3 days', now() - (random() * interval '365 days'), now()
FROM generate_series(1, 50000) n
CROSS JOIN LATERAL (SELECT id, default_unit_id FROM complaint_categories ORDER BY slug OFFSET (n % 12) LIMIT 1) c
-- Realistic after a year: most complaints are closed; only the last weeks' are still open (~8 %).
CROSS JOIN LATERAL (SELECT CASE WHEN n % 100 < 8 THEN (ARRAY['RECEIVED','TRIAGED','ASSIGNED','IN_PROGRESS'])[1 + (n % 4)]
                                WHEN n % 100 < 12 THEN 'RESOLVED' WHEN n % 100 < 15 THEN 'REJECTED' ELSE 'CLOSED' END AS st) s;
UPDATE complaints SET resolved_at = created_at + interval '2 days', satisfaction_score = CASE WHEN random() < 0.3 THEN 1 + floor(random() * 5)::int END
WHERE status IN ('RESOLVED', 'CLOSED');
INSERT INTO complaint_events (id, complaint_id, type, payload, visible_to_citizen, created_at)
SELECT gen_random_uuid(), c.id, (ARRAY['CREATED','ASSIGNED','STATUS_CHANGED','COMMENT'])[k]::"ComplaintEventType", '{}', k <> 4,
       c.created_at + k * interval '1 hour'
FROM complaints c, generate_series(1, 4) k;

-- Library: 1 unit with 60 desks, ~400 reservations a day for 270 days.
INSERT INTO library_resources (id, unit_id, type, name, updated_at)
SELECT gen_random_uuid(), (SELECT id FROM units ORDER BY name LIMIT 1), 'DESK', '[HACİM] Masa ' || n, now() FROM generate_series(1, 60) n;
INSERT INTO library_reservations (id, resource_id, unit_id, user_id, starts_at, ends_at, status, code, updated_at)
SELECT gen_random_uuid(), r.id, r.unit_id, pg_temp.random_user(),
       t, t + interval '2 hours', CASE WHEN t > now() THEN 'BOOKED' ELSE 'COMPLETED' END::"LibraryReservationStatus", 'HACIM1', now()
FROM library_resources r,
     LATERAL (SELECT (date_trunc('day', now() AT TIME ZONE 'Europe/Istanbul') + make_interval(days => d, hours => 9 + b * 2))
                     AT TIME ZONE 'Europe/Istanbul' AS t
              FROM generate_series(-270, 1) d, generate_series(0, 5) b) x
WHERE random() < 0.9;

-- Audit trail: 200 000 rows from 50 staff actors.
INSERT INTO audit_logs (id, actor_id, action, entity, entity_id, diff, created_at)
SELECT gen_random_uuid(), md5((n % 50)::text)::uuid,
       (ARRAY['COMPLAINT_STATUS_CHANGED','APPOINTMENT_CHECKED_IN','STAFF_LOGIN','ANNOUNCEMENT_CREATED','LIBRARY_CHECKED_IN'])[1 + n % 5],
       (ARRAY['complaint','appointment','user','announcement','library_reservation'])[1 + n % 5], gen_random_uuid()::text, '{}',
       now() - (random() * interval '365 days')
FROM generate_series(1, 200000) n;

-- Announcements (2 000 over the year), 60 pharmacies with two years of duty days.
INSERT INTO announcements (id, title, body, type, publish_start_at, publish_end_at, updated_at)
SELECT gen_random_uuid(), '[HACİM] Duyuru ' || n, '[HACİM]', (ARRAY['ANNOUNCEMENT','OUTAGE','EVENT'])[1 + n % 3]::"AnnouncementType",
       now() - (n * interval '4 hours'), now() - (n * interval '4 hours') + interval '7 days', now()
FROM generate_series(1, 2000) n;
INSERT INTO pharmacies (id, name, address, updated_at)
SELECT gen_random_uuid(), '[HACİM] Eczane ' || n, '[HACİM] Adres', now() FROM generate_series(1, 60) n;
INSERT INTO pharmacy_duty_days (id, pharmacy_id, date, starts_at, ends_at, source, fetched_at, updated_at)
SELECT gen_random_uuid(), p.id, d::date, d + interval '19 hours', d + interval '33 hours', 'SCRAPER', now(), now()
FROM generate_series(now()::date - 365, now()::date + 30, interval '1 day') d
CROSS JOIN LATERAL (SELECT id FROM pharmacies ORDER BY name OFFSET (extract(doy FROM d)::int % 60) LIMIT 2) p;
COMMIT;

VACUUM ANALYZE;

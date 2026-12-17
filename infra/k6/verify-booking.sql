-- After booking-open.js: every line must read 0 (docs/YUK-TESTI.md §5, K-124).
--   psql "$LOADTEST_DATABASE_URL" -f verify-booking.sql
\set ON_ERROR_STOP on
\set svc '''00000000-0000-4000-8000-00000000b002'''
SELECT 'overbooked_slots' AS check, count(*) AS bad
  FROM appointment_slots WHERE service_id = :svc AND booked_count > capacity
UNION ALL
SELECT 'counter_mismatch', count(*)
  FROM appointment_slots s
 WHERE s.service_id = :svc
   AND s.booked_count <> (SELECT count(*) FROM appointments a WHERE a.slot_id = s.id AND a.status = 'BOOKED')
UNION ALL
SELECT 'users_with_two_active', count(*)
  FROM (SELECT user_id FROM appointments WHERE service_id = :svc AND status = 'BOOKED' GROUP BY user_id HAVING count(*) > 1) d;
SELECT count(*) AS booked, (SELECT sum(capacity) FROM appointment_slots WHERE service_id = :svc) AS capacity
  FROM appointments WHERE service_id = :svc AND status = 'BOOKED';

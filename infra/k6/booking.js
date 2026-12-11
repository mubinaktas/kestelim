// Scenario: appointment race — N citizens hit the same slot (capacity C) at the same moment.
// Acceptance (CLAUDE.md §13 Faz 2): zero double bookings. Every request must end as a booking
// (201) or a clean "full" answer (409 SLOT_FULL / SLOT_UNAVAILABLE), never a 5xx.
//   psql "$DB" -v users=1000 -v capacity=20 -f seed-loadtest.sql
//   k6 run -e BASE_URL=http://localhost:3000 -e JWT_ACCESS_SECRET=... -e USERS=1000 booking.js
//   then: SELECT count(*) FROM appointments WHERE slot_id = '00000000-0000-4000-8000-00000000c001';
import http from 'k6/http';
import { check } from 'k6';
import { Counter } from 'k6/metrics';
import exec from 'k6/execution';
import { API, CONTESTED_SLOT_ID, citizenToken, loadTestUserId, uuidish } from './lib.js';

const booked = new Counter('bookings_created');
const full = new Counter('bookings_refused_full');
const USERS = Number(__ENV.USERS || 1000);

export const options = {
  scenarios: {
    race: {
      executor: 'per-vu-iterations',
      vus: Math.min(USERS, Number(__ENV.VUS || 200)),
      iterations: Math.ceil(USERS / Math.min(USERS, Number(__ENV.VUS || 200))),
      maxDuration: '2m',
    },
  },
  thresholds: {
    checks: ['rate==1'],
    'http_req_duration{endpoint:book}': ['p(95)<1000'],
  },
};

http.setResponseCallback(http.expectedStatuses(201, 409));

export default function () {
  const n = exec.scenario.iterationInTest + 1;
  if (n > USERS) return;
  const res = http.post(`${API}/appointments`, JSON.stringify({ slotId: CONTESTED_SLOT_ID }), {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${citizenToken(loadTestUserId(n))}`,
      'Idempotency-Key': `k6-${uuidish()}`,
    },
    tags: { endpoint: 'book' },
  });
  if (res.status === 201) booked.add(1);
  else if (res.status === 409) full.add(1);
  check(res, { 'booked or cleanly full': (r) => r.status === 201 || r.status === 409 });
}

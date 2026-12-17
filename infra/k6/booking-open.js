// "Appointments open at 09:00" (CLAUDE.md §6.3, §11, K-124): USERS citizens arrive within a few
// seconds and race for SLOTS × CAPACITY places of one service. Each tries up to 3 random slots and
// stops at the first booking. Correctness is checked in the DB afterwards (verify-booking.sql).
//   psql "$DB" -v users=3000 -v slots=300 -v capacity=5 -f seed-target.sql
//   k6 run -e JWT_ACCESS_SECRET=… -e USERS=3000 -e SLOTS=300 booking-open.js
//   psql "$DB" -f verify-booking.sql      # every check must read 0
import http from 'k6/http';
import { check } from 'k6';
import { Counter } from 'k6/metrics';
import exec from 'k6/execution';
import { API, citizenToken, loadTestUserId, uuidish } from './lib.js';

const USERS = Number(__ENV.USERS || 3000);
const SLOTS = Number(__ENV.SLOTS || 300);
const ARRIVAL = __ENV.ARRIVAL || '10s'; // how fast the crowd shows up
const booked = new Counter('bookings_created');
const refused = new Counter('bookings_refused_full');
const gaveUp = new Counter('citizens_without_booking');

export function targetSlotId(n) {
  return `00000000-0000-4000-8000-0000d${String(n).padStart(7, '0')}`;
}

export const options = {
  scenarios: {
    opening: {
      executor: 'ramping-arrival-rate',
      startRate: 0,
      timeUnit: '1s',
      // USERS iterations spread over ARRIVAL: a triangle that reaches 2·USERS/ARRIVAL per second.
      stages: [
        { duration: ARRIVAL, target: Math.ceil((2 * USERS) / parseDuration(ARRIVAL)) },
        { duration: '1s', target: 0 }, // rounding slack; iterations past USERS return at once
      ],
      // Every citizen gets a VU up front: a late VU would turn into a dropped iteration, i.e. a
      // citizen who never tried, which hides contention instead of measuring it.
      preAllocatedVUs: USERS,
      maxVUs: USERS,
    },
  },
  thresholds: {
    checks: ['rate==1'], // only 201 or a clean 409, never 5xx
    'http_req_duration{endpoint:book}': ['p(95)<1000'],
  },
  summaryTrendStats: ['avg', 'med', 'p(90)', 'p(95)', 'p(99)', 'max'],
};

function parseDuration(d) {
  const m = /^(\d+)(s|m)$/.exec(d);
  if (!m) throw new Error(`ARRIVAL must look like 10s or 1m, got ${d}`);
  return Number(m[1]) * (m[2] === 'm' ? 60 : 1);
}

http.setResponseCallback(http.expectedStatuses(201, 409));

export default function () {
  const n = exec.scenario.iterationInTest + 1;
  if (n > USERS) return;
  const auth = `Bearer ${citizenToken(loadTestUserId(n))}`;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const slotId = targetSlotId(1 + Math.floor(Math.random() * SLOTS));
    const res = http.post(`${API}/appointments`, JSON.stringify({ slotId }), {
      headers: { 'Content-Type': 'application/json', Authorization: auth, 'Idempotency-Key': `k6-${uuidish()}` },
      tags: { endpoint: 'book' },
    });
    check(res, { 'booked or cleanly refused': (r) => r.status === 201 || r.status === 409 });
    if (res.status === 201) {
      booked.add(1);
      return;
    }
    refused.add(1);
    // A second active booking for the same service is refused by rule; stop on anything but "full".
    const code = res.status === 409 ? res.json('code') : null;
    if (code !== 'SLOT_FULL' && code !== 'SLOT_UNAVAILABLE') break;
  }
  gaveUp.add(1);
}

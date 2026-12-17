// Target-scale traffic mix (CLAUDE.md §11: 2–3 k req/s bursts, ~3000 concurrent users). K-124.
// Open model (arrival rate), so a slow API shows up as latency and dropped iterations, not as a
// politely slower client. One request per iteration, drawn from WEIGHTS.
//   k6 run -e PROFILE=smoke target-mix.js                       # wiring check, 20 req/s
//   k6 run -e PROFILE=peak  -e RPS=2500 -e JWT_ACCESS_SECRET=… target-mix.js
//   k6 run -e PROFILE=spike -e RPS=3000 …   |   -e PROFILE=soak -e RPS=300 -e SOAK=60m …
// Several generators: give each RPS / N (e.g. two machines with -e RPS=1250). See docs/YUK-TESTI.md §5.
import http from 'k6/http';
import { check } from 'k6';
import exec from 'k6/execution';
import { API, citizenToken, loadTestUserId } from './lib.js';

const PROFILE = __ENV.PROFILE || 'smoke';
const RPS = Number(__ENV.RPS || (PROFILE === 'smoke' ? 20 : 2500));
const USERS = Number(__ENV.USERS || 3000);
// OTP share is off unless asked for: a single generator IP hits OTP_MAX_PER_IP_PER_HOUR at once.
const OTP_WEIGHT = Number(__ENV.OTP_WEIGHT || 0);
const AUTH = Boolean(__ENV.JWT_ACCESS_SECRET);

// [endpoint, path, weight, tier]. Tier "read" = public, CDN-cacheable in production (§11);
// "auth" = personal, never cached. Weights: share of requests in a peak minute (assumption, K-124).
const WEIGHTS = [
  ['home', '/home', 30, 'read'],
  ['pharmacies', '/pharmacies/duty', 15, 'read'],
  ['markets', '/markets/today', 12, 'read'],
  ['announcements', '/announcements', 10, 'read'],
  ['app_config', '/app-config', 8, 'read'],
  ['contacts', '/emergency-contacts', 4, 'read'],
  ['events', '/events', 4, 'read'],
  ['outages', '/outages', 3, 'read'],
  ['neighborhoods', '/neighborhoods', 2, 'read'],
  ...(AUTH
    ? [
        ['me', '/me', 3, 'auth'],
        ['my_appointments', '/appointments/mine', 4, 'auth'],
        ['my_complaints', '/complaints/mine', 3, 'auth'],
      ]
    : []),
  ...(OTP_WEIGHT > 0 ? [['otp', '/auth/otp/request', OTP_WEIGHT, 'otp']] : []),
];
const TOTAL = WEIGHTS.reduce((s, w) => s + w[2], 0);

function arrival(stages, startRate = 0) {
  const peak = Math.max(...stages.map((s) => s.target), startRate, 1);
  return {
    executor: 'ramping-arrival-rate',
    startRate,
    timeUnit: '1s',
    stages,
    // ~0.25 s per request at worst before k6 has to grow the pool; maxVUs bounds generator memory.
    preAllocatedVUs: Math.min(Math.ceil(peak / 4), 1500),
    maxVUs: Math.min(peak * 2, 6000),
  };
}

const PROFILES = {
  smoke: arrival([{ duration: '30s', target: RPS }], RPS),
  // Sunday morning / appointment opening: ramp, hold, release.
  peak: arrival([
    { duration: '2m', target: RPS },
    { duration: __ENV.HOLD || '5m', target: RPS },
    { duration: '1m', target: 0 },
  ]),
  // Announcement / disaster moment: calm, then everybody at once.
  spike: arrival(
    [
      { duration: '1m', target: Math.ceil(RPS / 10) },
      { duration: '10s', target: RPS },
      { duration: '2m', target: RPS },
      { duration: '30s', target: Math.ceil(RPS / 10) },
    ],
    Math.ceil(RPS / 10),
  ),
  // Leaks, pool exhaustion, slow growth: moderate, long.
  soak: arrival([{ duration: __ENV.SOAK || '60m', target: RPS }], RPS),
};
if (!PROFILES[PROFILE]) throw new Error(`unknown PROFILE ${PROFILE}`);

export const options = {
  scenarios: { [PROFILE]: PROFILES[PROFILE] },
  thresholds: {
    // §11 SLOs, uncached path (this hits the API directly; a CDN would take most "read" traffic).
    'http_req_duration{tier:read}': ['p(95)<400', 'p(99)<1000'],
    'http_req_duration{tier:auth}': ['p(95)<400', 'p(99)<1000'],
    // Critical error rate < 0.5 % (429 on OTP is an expected answer, see responseCallback below).
    http_req_failed: ['rate<0.005'],
    checks: ['rate>0.995'],
  },
  summaryTrendStats: ['avg', 'med', 'p(90)', 'p(95)', 'p(99)', 'max'],
};

const OK = http.expectedStatuses({ min: 200, max: 299 });
const OK_OR_LIMITED = http.expectedStatuses({ min: 200, max: 299 }, 429);
let token = null; // one citizen per VU, signed once (signing per request would load the generator)

function pick() {
  let r = Math.random() * TOTAL;
  for (const w of WEIGHTS) {
    r -= w[2];
    if (r < 0) return w;
  }
  return WEIGHTS[0];
}

export default function () {
  const [endpoint, path, , tier] = pick();
  const tags = { endpoint, tier };
  let res;
  if (tier === 'otp') {
    // Distinct numbers (per-phone limit 5/h); +90538… is outside the seeded users.
    const phone = `+90538${String(Math.floor(Math.random() * 1e7)).padStart(7, '0')}`;
    res = http.post(`${API}${path}`, JSON.stringify({ phone }), {
      headers: { 'Content-Type': 'application/json' },
      tags,
      responseCallback: OK_OR_LIMITED,
    });
    check(res, { 'otp 2xx or 429': (r) => (r.status >= 200 && r.status < 300) || r.status === 429 });
    return;
  }
  const headers = {};
  if (tier === 'auth') {
    if (!token) token = citizenToken(loadTestUserId((exec.vu.idInTest % USERS) + 1));
    headers.Authorization = `Bearer ${token}`;
  }
  res = http.get(`${API}${path}`, { headers, tags, responseCallback: OK });
  check(res, { [`${tier} 2xx`]: (r) => r.status >= 200 && r.status < 300 });
}

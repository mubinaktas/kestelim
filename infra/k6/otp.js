// Scenario: OTP request burst (many people signing in at once, e.g. appointment opening).
// The per-IP limit (OTP_MAX_PER_IP_PER_HOUR, default 20) is meant to stop a single source; k6 runs
// from one IP, so to measure the endpoint itself run the API under test with a high per-IP limit
// and keep the per-phone limit. 429s count as "expected" here; 5xx do not.
//   k6 run -e BASE_URL=http://localhost:3000 otp.js
import http from 'k6/http';
import { check } from 'k6';
import { Counter } from 'k6/metrics';
import { API } from './lib.js';

const limited = new Counter('otp_rate_limited');

export const options = {
  scenarios: {
    otp: {
      executor: 'constant-arrival-rate',
      rate: Number(__ENV.RATE || 50),
      timeUnit: '1s',
      duration: __ENV.DURATION || '30s',
      preAllocatedVUs: 50,
      maxVUs: 200,
    },
  },
  thresholds: {
    'http_req_duration{expected_response:true}': ['p(95)<400'],
    checks: ['rate>0.995'],
  },
};

http.setResponseCallback(http.expectedStatuses(200, 201, 429));

export default function () {
  // Test-only numbers in the +90 539 range seeded for load tests; console SMS provider only.
  const phone = `+90539${String(Math.floor(Math.random() * 9_000_000) + 1_000_000)}`;
  const res = http.post(`${API}/auth/otp/request`, JSON.stringify({ phone }), {
    headers: { 'Content-Type': 'application/json' },
    tags: { endpoint: 'otp_request' },
  });
  if (res.status === 429) limited.add(1);
  check(res, { 'no server error': (r) => r.status < 500 });
}

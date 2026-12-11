// Scenario: home screen load (Sunday morning / announcement moment). Anonymous reads only.
//   k6 run -e BASE_URL=http://localhost:3000 home.js
import http from 'k6/http';
import { check, sleep } from 'k6';
import { API } from './lib.js';

export const options = {
  scenarios: {
    home: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '10s', target: Number(__ENV.VUS || 50) },
        { duration: __ENV.HOLD || '40s', target: Number(__ENV.VUS || 50) },
        { duration: '5s', target: 0 },
      ],
    },
  },
  thresholds: {
    // CLAUDE.md §11 SLO (uncached path; a CDN would serve most of this in production).
    'http_req_duration{endpoint:home}': ['p(95)<400'],
    http_req_failed: ['rate<0.005'],
  },
};

const paths = [
  ['home', '/home'],
  ['pharmacies', '/pharmacies/duty'],
  ['markets', '/markets/today'],
  ['announcements', '/announcements'],
  ['contacts', '/emergency-contacts'],
];

export default function () {
  for (const [endpoint, path] of paths) {
    const res = http.get(`${API}${path}`, { tags: { endpoint } });
    check(res, { [`${endpoint} 200`]: (r) => r.status === 200 });
  }
  sleep(1);
}

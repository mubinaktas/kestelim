import request from 'supertest';
import { createDbTestApp, TestApp } from '../testing/app';
import { createTestDatabase, describeDb, TestDatabase } from '../testing/db';

const TOKEN = 'metrics-token-metrics-token-metrics-0001';

/** K-102: /metrics behind a token, route-template labels, structured access log. */
describeDb('Observability on the real app', () => {
  let db: TestDatabase;
  let t: TestApp;
  const http = () => request(t.app.getHttpServer());

  beforeAll(async () => {
    db = await createTestDatabase();
    t = await createDbTestApp(db.url, { METRICS_TOKEN: TOKEN });
  }, 90_000);

  afterAll(async () => {
    await t?.app.close();
    await db?.drop();
  });

  it('hides /metrics without the right bearer token (404, like an unknown path)', async () => {
    await http().get('/metrics').expect(404);
    await http().get('/metrics').set('Authorization', 'Bearer wrong').expect(404);
    await http().get('/metrics').set('Authorization', `Bearer ${TOKEN}x`).expect(404);
    await http().get('/api/v1/metrics').set('Authorization', `Bearer ${TOKEN}`).expect(404);
  });

  it('counts requests by route template, never by raw id', async () => {
    const id = '0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b';
    await http().get(`/api/v1/announcements/${id}`).expect(404);
    await http().get('/health').expect(200);
    await http().get('/no/such/path/0532').expect(404);

    const res = await http().get('/metrics').set('Authorization', `Bearer ${TOKEN}`).expect(200);
    expect(res.headers['content-type']).toMatch(/^text\/plain/);
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.text).toContain('kestelim_http_requests_total{method="GET",route="/api/v1/announcements/:id",status="404"} 1');
    expect(res.text).toContain('kestelim_http_requests_total{method="GET",route="/health",status="200"}');
    expect(res.text).toContain('route="unmatched"');
    expect(res.text).toContain('kestelim_http_request_duration_seconds_bucket');
    expect(res.text).toContain('kestelim_process_cpu_seconds_total');
    expect(res.text).not.toContain(id);
    expect(res.text).not.toContain('0532');
    expect(res.text).not.toContain('route="/metrics"');
  });
});

describeDb('Access log', () => {
  let db: TestDatabase;
  let t: TestApp;

  beforeAll(async () => {
    db = await createTestDatabase();
    t = await createDbTestApp(db.url, { ACCESS_LOG: 'true' });
  }, 90_000);

  afterAll(async () => {
    await t?.app.close();
    await db?.drop();
  });

  it('writes one line per request with the route template, status, duration and request id — no query string', async () => {
    const lines: unknown[] = [];
    const { Logger } = await import('@nestjs/common');
    const spy = jest.spyOn(Logger.prototype, 'log').mockImplementation((m: unknown) => void lines.push(m));
    try {
      await request(t.app.getHttpServer()).get('/api/v1/pharmacies/duty?phone=05321234567').set('X-Request-Id', 'req-access-log-1');
    } finally {
      spy.mockRestore();
    }
    const entry = lines.find((l) => (l as { msg?: string }).msg === 'request') as Record<string, unknown>;
    expect(entry).toMatchObject({ method: 'GET', route: '/api/v1/pharmacies/duty', requestId: 'req-access-log-1' });
    expect(typeof entry.status).toBe('number');
    expect(typeof entry.ms).toBe('number');
    expect(JSON.stringify(entry)).not.toContain('0532');
  });
});

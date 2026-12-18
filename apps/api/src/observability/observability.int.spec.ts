import request from 'supertest';
import { ShutdownState } from '../health/shutdown-state';
import { JobExecutor } from '../jobs/job-executor';
import { DataFreshnessMetrics } from './data-freshness.metrics';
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
    t = await createDbTestApp(db.url, { METRICS_TOKEN: TOKEN, APP_VERSION: 'test-sha-1' });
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
    // Labels only: a numeric sample value (bytes, timestamps) may contain any digits.
    const labels = (res.text.match(/\{[^}]*\}/g) ?? []).join('\n');
    expect(labels).not.toContain(id);
    expect(labels).not.toContain('0532');
    expect(res.text).not.toContain('route="/metrics"');
  });

  const metrics = async () => (await http().get('/metrics').set('Authorization', `Bearer ${TOKEN}`).expect(200)).text;

  it('build info, job runs and data source freshness are exported (K-112)', async () => {
    const exec = t.app.get(JobExecutor);
    await exec.execute({ name: 'obs-test-ok', everyMs: 60_000, run: () => Promise.resolve() });
    await exec.execute({ name: 'obs-test-fail', everyMs: 60_000, run: () => Promise.reject(new Error('boom')) });
    const finished = new Date('2026-12-18T05:30:00Z');
    await db.prisma.dataSourceRun.createMany({
      data: [
        { source: 'obs-pharmacy', startedAt: new Date('2026-12-18T05:29:00Z'), finishedAt: finished, status: 'SUCCESS', recordCount: 3 },
        { source: 'obs-pharmacy', startedAt: new Date('2026-12-18T06:29:00Z'), finishedAt: new Date('2026-12-18T06:30:00Z'), status: 'FAILED' },
      ],
    });

    t.app.get(DataFreshnessMetrics).clearCache();
    const text = await metrics();
    expect(text).toContain('kestelim_build_info{version="test-sha-1"} 1');
    expect(text).toContain('kestelim_job_runs_total{job="obs-test-ok",outcome="done"} 1');
    expect(text).toContain('kestelim_job_runs_total{job="obs-test-fail",outcome="failed"} 1');
    expect(text).toMatch(/kestelim_job_last_success_timestamp_seconds\{job="obs-test-ok"\} \d+/);
    expect(text).not.toMatch(/kestelim_job_last_success_timestamp_seconds\{job="obs-test-fail"\}/);
    expect(text).toContain(`kestelim_data_source_last_success_timestamp_seconds{source="obs-pharmacy"} ${finished.getTime() / 1000}`);
    expect(text).toContain(`kestelim_data_source_last_run_timestamp_seconds{source="obs-pharmacy"} ${Date.parse('2026-12-18T06:30:00Z') / 1000}`);
  });

  it('liveness carries the version; readiness lists the checks and only the database decides (K-112)', async () => {
    const live = (await http().get('/health').expect(200)).body as { version: string; uptimeSeconds: number };
    expect(live).toMatchObject({ status: 'ok', version: 'test-sha-1' });
    expect(typeof live.uptimeSeconds).toBe('number');

    const ready = await http().get('/health/ready').expect(200);
    expect(ready.headers['cache-control']).toBe('no-store');
    expect(ready.body).toMatchObject({ status: 'ok', db: 'up', checks: { db: 'up', redis: 'off' }, version: 'test-sha-1' });
    expect(['in-process', 'bullmq', 'off']).toContain((ready.body as { checks: { scheduler: string } }).checks.scheduler);
  });

  // Last: draining is one-way for the app instance.
  it('after SIGTERM the replica reports 503 "draining" while it still serves requests (K-112)', async () => {
    t.app.get(ShutdownState).startDraining();
    const ready = await http().get('/health/ready').expect(503);
    expect(ready.body).toMatchObject({ status: 'draining', db: 'up' });
    await http().get('/health').expect(200);
    await http().get('/api/v1/announcements').expect(200);
  });
});

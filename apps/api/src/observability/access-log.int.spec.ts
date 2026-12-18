import request from 'supertest';
import { createDbTestApp, TestApp } from '../testing/app';
import { createTestDatabase, describeDb, TestDatabase } from '../testing/db';

/**
 * K-102 / K-112: one structured access-log line per request. Own file: the app's config is read once per module
 * registry, so a second app in the same spec file would still point at the first (dropped) database.
 */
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
      await request(t.app.getHttpServer()).get('/api/v1/pharmacies/duty?phone=05321234567').set('X-Request-Id', 'req-access-log-1').expect(400); // unknown query parameter: refused, and still logged without it
    } finally {
      spy.mockRestore();
    }
    const entry = lines.find((l) => (l as { msg?: string }).msg === 'request') as Record<string, unknown>;
    expect(entry).toMatchObject({ method: 'GET', route: '/api/v1/pharmacies/duty', requestId: 'req-access-log-1' });
    expect(typeof entry.status).toBe('number');
    expect(typeof entry.ms).toBe('number');
    expect(JSON.stringify(entry)).not.toContain('0532');
    expect(entry.actor).toBe('anonymous');
  });

  it('a signed-in request is logged as its audience, without the user id (K-112)', async () => {
    const { JwtService: Jwt } = await import('@nestjs/jwt');
    const u = await db.prisma.user.create({ data: { phoneE164: '+905329990113' } });
    const token = t.app.get(Jwt).sign({ sub: u.id, role: 'CITIZEN', typ: 'citizen' });
    const lines: unknown[] = [];
    const { Logger } = await import('@nestjs/common');
    const spy = jest.spyOn(Logger.prototype, 'log').mockImplementation((m: unknown) => void lines.push(m));
    try {
      await request(t.app.getHttpServer()).get('/api/v1/me').set('Authorization', `Bearer ${token}`).expect(200);
    } finally {
      spy.mockRestore();
    }
    const entry = lines.find((l) => (l as { msg?: string }).msg === 'request') as Record<string, unknown>;
    expect(entry).toMatchObject({ route: '/api/v1/me', status: 200, actor: 'citizen' });
    expect(typeof entry.bytes).toBe('number');
    expect(JSON.stringify(entry)).not.toContain(u.id);
  });
});

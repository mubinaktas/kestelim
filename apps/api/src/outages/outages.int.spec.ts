import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import type { Role } from '../auth/auth.types';
import { PushSender, RecordingPushSender } from '../notifications/push-sender';
import { createDbTestApp, TestApp } from '../testing/app';
import { createTestDatabase, describeDb, TestDatabase } from '../testing/db';
import { truncate } from '../testing/truncate';
import { OutagePushService } from './outage-push.service';

const HOUR = 3_600_000;
const iso = (ms: number) => new Date(Date.now() + ms).toISOString();

describeDb('Outages on real PostgreSQL (list, neighborhood filter, push once, panel + audit)', () => {
  let db: TestDatabase;
  let t: TestApp;
  let editor: Record<string, string>;
  let hoodA: string;
  let hoodB: string;
  const push = new RecordingPushSender();
  const http = () => request(t.app.getHttpServer());
  let seq = 0;

  async function staff(role: Role) {
    const u = await db.prisma.user.create({ data: { role, fullName: `[ÖRNEK] ${role}` } });
    return { Authorization: `Bearer ${t.app.get(JwtService).sign({ sub: u.id, role, typ: 'staff' })}` };
  }

  async function resident(neighborhoodId: string, outages: boolean) {
    seq += 1;
    await db.prisma.user.create({
      data: {
        phoneE164: `+90536${String(seq).padStart(7, '0')}`,
        neighborhoodId,
        notifPrefs: { outages },
        devices: { create: { installationId: `out-inst-${seq}-xxxx`, platform: 'ANDROID', fcmToken: `out-tok-${seq}` } },
      },
    });
  }

  const base = (over: Record<string, unknown> = {}) => ({
    utility: 'WATER',
    title: '[ÖRNEK] Planlı su kesintisi',
    description: '[ÖRNEK] Ana hat bakımı.',
    provider: 'BUSKİ',
    providerPhone: '185',
    startsAt: iso(2 * HOUR),
    endsAt: iso(6 * HOUR),
    source: '[ÖRNEK] BUSKİ duyurusu',
    ...over,
  });
  const create = async (over: Record<string, unknown> = {}) =>
    (await http().post('/api/v1/admin/outages').set(editor).send(base(over)).expect(201)).body as { id: string; status: string };

  beforeAll(async () => {
    db = await createTestDatabase();
    t = await createDbTestApp(db.url, {}, [[PushSender, push]]);
    editor = await staff('CONTENT_EDITOR');
    hoodA = (await db.prisma.neighborhood.create({ data: { name: '[ÖRNEK] A' } })).id;
    hoodB = (await db.prisma.neighborhood.create({ data: { name: '[ÖRNEK] B' } })).id;
  }, 90_000);

  afterAll(async () => {
    await t?.app.close();
    await db?.drop();
  });

  beforeEach(async () => {
    push.sent.splice(0);
    await truncate(db.prisma, ['outages']);
  });

  it('lists active before planned, filters by neighborhood, hides stale ones, keeps recently resolved', async () => {
    const planned = await create({ neighborhoodIds: [hoodA] });
    const active = await create({ utility: 'ELECTRICITY', provider: 'UEDAŞ', startsAt: iso(-HOUR), endsAt: null });
    const resolved = await create({ startsAt: iso(-3 * HOUR), endsAt: iso(HOUR), neighborhoodIds: [hoodB] });
    await http().post(`/api/v1/admin/outages/${resolved.id}/resolve`).set(editor).expect(200);
    await db.prisma.outage.create({
      data: { ...base(), startsAt: new Date(Date.now() - 50 * HOUR), endsAt: new Date(Date.now() - 30 * HOUR), neighborhoodIds: [] } as never,
    });

    const all = await http().get('/api/v1/outages').expect(200);
    expect(all.headers['cache-control']).toContain('max-age=60');
    const items = (all.body as { items: { id: string; status: string }[] }).items;
    expect(items.map((i) => [i.id, i.status])).toEqual([
      [active.id, 'ACTIVE'],
      [planned.id, 'PLANNED'],
      [resolved.id, 'RESOLVED'],
    ]);
    const a = await http().get(`/api/v1/outages?neighborhoodId=${hoodA}`).expect(200);
    expect((a.body as { items: { id: string }[] }).items.map((i) => i.id)).toEqual([active.id, planned.id]);
    const power = await http().get('/api/v1/outages?utility=ELECTRICITY').expect(200);
    expect((power.body as { items: unknown[] }).items).toHaveLength(1);
  });

  it('push goes once, only to opted-in residents of affected neighborhoods; can be withdrawn before', async () => {
    await resident(hoodA, true);
    await resident(hoodA, false);
    await resident(hoodB, true);
    const o = await create({ neighborhoodIds: [hoodA], requestPush: true, urgent: true });

    const job = t.app.get(OutagePushService);
    const [x, y] = await Promise.all([job.run(), job.run()]);
    expect(x + y).toBe(1);
    expect(await job.run()).toBe(0);
    expect(push.sent).toHaveLength(1);
    expect(push.sent[0].tokens).toHaveLength(1);
    expect(push.sent[0].message.title).toBe('Planlı kesinti: [ÖRNEK] Planlı su kesintisi');
    const admin = await http().get(`/api/v1/admin/outages/${o.id}`).set(editor).expect(200);
    expect(admin.body).toMatchObject({ pushRecipients: 1 });
    await http().delete(`/api/v1/admin/outages/${o.id}/push`).set(editor).expect(409);

    const other = await create();
    await http().post(`/api/v1/admin/outages/${other.id}/push`).set(editor).expect(200);
    await http().delete(`/api/v1/admin/outages/${other.id}/push`).set(editor).expect(200);
    expect(await job.run()).toBe(0);
  });

  it('roles, validation, resolve locks edits, soft delete; every write audited', async () => {
    const started = new Date();
    await http().post('/api/v1/admin/outages').set(await staff('STAFF')).send(base()).expect(403);
    await http().post('/api/v1/admin/outages').set(editor).send(base({ source: undefined })).expect(400);
    await http().post('/api/v1/admin/outages').set(editor).send(base({ endsAt: iso(HOUR) })).expect(400);
    await http().post('/api/v1/admin/outages').set(editor).send(base({ neighborhoodIds: ['0190c0de-0000-7000-8000-000000000999'] })).expect(400);

    const o = await create({ startsAt: iso(-HOUR), endsAt: null });
    const endsAt = iso(3 * HOUR);
    await http().patch(`/api/v1/admin/outages/${o.id}`).set(editor).send({ endsAt }).expect(200);
    await http().patch(`/api/v1/admin/outages/${o.id}`).set(editor).send({ endsAt }).expect(200);
    await http().post(`/api/v1/admin/outages/${o.id}/resolve`).set(editor).expect(200);
    expect((await http().patch(`/api/v1/admin/outages/${o.id}`).set(editor).send({ title: 'x y z' }).expect(409)).body).toMatchObject({ code: 'OUTAGE_RESOLVED' });
    await http().post(`/api/v1/admin/outages/${o.id}/push`).set(editor).expect(409);
    await http().delete(`/api/v1/admin/outages/${o.id}`).set(editor).expect(204);
    await http().get(`/api/v1/outages/${o.id}`).expect(404);

    const actions = (await db.prisma.auditLog.findMany({ where: { entity: 'outage', createdAt: { gte: started } }, orderBy: { createdAt: 'asc' } })).map((a) => a.action);
    // The second identical PATCH changes nothing and writes no audit row.
    expect(actions).toEqual(['OUTAGE_CREATED', 'OUTAGE_UPDATED', 'OUTAGE_RESOLVED', 'OUTAGE_DELETED']);
  });
});

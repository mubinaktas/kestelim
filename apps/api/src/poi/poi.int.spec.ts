import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import type { Role } from '../auth/auth.types';
import { istanbulDate } from '../common/istanbul-time';
import { createDbTestApp, TestApp } from '../testing/app';
import { createTestDatabase, describeDb, TestDatabase } from '../testing/db';
import { truncate } from '../testing/truncate';

describeDb('Map / POI on real PostgreSQL (layers, source rules, panel + audit)', () => {
  let db: TestDatabase;
  let t: TestApp;
  let editor: Record<string, string>;
  const http = () => request(t.app.getHttpServer());
  const today = istanbulDate(new Date());

  async function staff(role: Role) {
    const u = await db.prisma.user.create({ data: { role, fullName: `[ÖRNEK] ${role}` } });
    return { Authorization: `Bearer ${t.app.get(JwtService).sign({ sub: u.id, role, typ: 'staff' })}` };
  }

  const base = (over: Record<string, unknown> = {}) => ({
    name: '[ÖRNEK] Aile Sağlığı Merkezi',
    category: 'HEALTH_CENTER',
    lat: 40.2,
    lng: 29.21,
    phone: '0224 000 00 00',
    source: '[ÖRNEK] il sağlık müdürlüğü listesi',
    sourceCheckedOn: today,
    ...over,
  });

  beforeAll(async () => {
    db = await createTestDatabase();
    t = await createDbTestApp(db.url);
    editor = await staff('CONTENT_EDITOR');
  }, 90_000);

  afterAll(async () => {
    await t?.app.close();
    await db?.drop();
  });

  beforeEach(() => truncate(db.prisma, ['pois', 'pharmacies', 'markets']));

  it('empty map says configured: false; pharmacies and markets with coordinates join the layers', async () => {
    const empty = await http().get('/api/v1/poi').expect(200);
    expect(empty.body).toEqual({ configured: false, items: [] });
    expect(empty.headers['cache-control']).toContain('public');

    await db.prisma.pharmacy.create({ data: { name: '[ÖRNEK] Eczane', address: 'x', phones: ['02240000000'], lat: 40.2, lng: 29.2 } });
    await db.prisma.pharmacy.create({ data: { name: '[ÖRNEK] Konumsuz Eczane', address: 'y' } });
    await db.prisma.market.create({ data: { name: '[ÖRNEK] Pazar', address: 'z', lat: 40.19, lng: 29.22 } });
    await http().post('/api/v1/admin/poi').set(editor).send(base()).expect(201);
    await http().post('/api/v1/admin/poi').set(editor).send(base({ name: '[ÖRNEK] Park', category: 'PARK', phone: undefined })).expect(201);

    const all = await http().get('/api/v1/poi').expect(200);
    const body = all.body as { configured: boolean; items: { kind: string; category: string; phone: string | null }[] };
    expect(body.configured).toBe(true);
    expect(body.items.map((i) => i.category).sort()).toEqual(['HEALTH_CENTER', 'MARKET_PLACE', 'PARK', 'PHARMACY']);
    expect(body.items.find((i) => i.kind === 'PHARMACY')?.phone).toBe('02240000000');

    const some = await http().get('/api/v1/poi?category=PARK,PHARMACY').expect(200);
    expect((some.body as { items: { category: string }[] }).items.map((i) => i.category).sort()).toEqual(['PARK', 'PHARMACY']);
    const onlyPharm = await http().get('/api/v1/poi?category=PHARMACY').expect(200);
    expect((onlyPharm.body as { items: unknown[] }).items).toHaveLength(1);
    await http().get('/api/v1/poi?category=CASTLE').expect(400);
  });

  it('requires source and a checked-on day (not in the future), coordinates in Bursa; roles enforced', async () => {
    await http().post('/api/v1/admin/poi').set(await staff('STAFF')).send(base()).expect(403);
    await http().post('/api/v1/admin/poi').set(editor).send(base({ source: undefined })).expect(400);
    await http().post('/api/v1/admin/poi').set(editor).send(base({ sourceCheckedOn: undefined })).expect(400);
    const future = await http().post('/api/v1/admin/poi').set(editor).send(base({ sourceCheckedOn: '2099-01-01' })).expect(400);
    expect((future.body as { details: { fields: string[] } }).details.fields).toEqual(['sourceCheckedOn']);
    await http().post('/api/v1/admin/poi').set(editor).send(base({ lat: 29.21, lng: 40.2 })).expect(400);
  });

  it('a new phone or location needs a new checked-on day; changes are audited; hide and delete', async () => {
    const created = (await http().post('/api/v1/admin/poi').set(editor).send(base({ sourceCheckedOn: '2026-01-05' })).expect(201)).body as { id: string };
    const id = created.id;

    const stale = await http().patch(`/api/v1/admin/poi/${id}`).set(editor).send({ phone: '0224 111 11 11' }).expect(400);
    expect((stale.body as { details: { fields: string[] } }).details.fields).toEqual(['sourceCheckedOn']);
    await http().patch(`/api/v1/admin/poi/${id}`).set(editor).send({ phone: '0224 111 11 11', sourceCheckedOn: today }).expect(200);
    // Name and description fixes need no new check.
    await http().patch(`/api/v1/admin/poi/${id}`).set(editor).send({ description: 'Girişi arka bahçeden' }).expect(200);

    await http().patch(`/api/v1/admin/poi/${id}`).set(editor).send({ active: false }).expect(200);
    await http().get(`/api/v1/poi/${id}`).expect(404);
    expect(((await http().get('/api/v1/poi').expect(200)).body as { configured: boolean }).configured).toBe(false);

    await http().delete(`/api/v1/admin/poi/${id}`).set(editor).expect(204);
    await http().get(`/api/v1/admin/poi/${id}`).set(editor).expect(404);
    const actions = (await db.prisma.auditLog.findMany({ where: { entity: 'poi', entityId: id }, orderBy: { createdAt: 'asc' } })).map((a) => a.action);
    expect(actions).toEqual(['POI_CREATED', 'POI_UPDATED', 'POI_UPDATED', 'POI_UPDATED', 'POI_DELETED']);
  });
});

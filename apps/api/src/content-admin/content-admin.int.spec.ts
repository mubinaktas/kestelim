import { JwtService } from '@nestjs/jwt';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import request from 'supertest';
import type { Role } from '../auth/auth.types';
import { istanbulDate } from '../common/istanbul-time';
import { addDays } from '../markets/market-day';
import { InMemoryObjectStorage, ObjectStorage } from '../storage/object-storage';
import { createDbTestApp, TestApp } from '../testing/app';
import { createTestDatabase, describeDb, TestDatabase } from '../testing/db';
import { ContentCacheInvalidator, RecordingContentCacheInvalidator } from './content-cache';

const jpg = readFileSync(join(__dirname, '../complaints/media/fixtures/with-gps.jpg'));
const gif = readFileSync(join(__dirname, '../complaints/media/fixtures/plain.gif'));

/** Typed view of JSON responses (keeps the assertions lint-clean). */
interface Body {
  id: string;
  code: string;
  details: { fields: string[] };
  configured: boolean;
  schedule: { id: string }[];
  exceptions: { id: string }[];
  items: { id: string }[];
  pushRequestedAt: string | null;
  previewUrl: string | null;
  muhtarPhone: string | null;
}
const b = (r: { body: unknown }) => r.body as Body;

describeDb('Panel content management on real PostgreSQL (K-080)', () => {
  let db: TestDatabase;
  let t: TestApp;
  let jwt: JwtService;
  const cache = new RecordingContentCacheInvalidator();
  const storage = new InMemoryObjectStorage();
  const http = () => request(t.app.getHttpServer());
  const today = istanbulDate(new Date());
  let editor: Record<string, string>;
  let editorId: string;

  async function staff(role: Role) {
    const u = await db.prisma.user.create({ data: { role, fullName: `[ÖRNEK] ${role}` } });
    return { id: u.id, auth: { Authorization: `Bearer ${jwt.sign({ sub: u.id, role, typ: 'staff' })}` } };
  }

  const audits = (action: string) => db.prisma.auditLog.findMany({ where: { action }, orderBy: { createdAt: 'asc' } });

  beforeAll(async () => {
    db = await createTestDatabase();
    t = await createDbTestApp(db.url, {}, [
      [ContentCacheInvalidator, cache],
      [ObjectStorage, storage],
    ]);
    jwt = t.app.get(JwtService);
    const e = await staff('CONTENT_EDITOR');
    editor = e.auth;
    editorId = e.id;
  }, 90_000);

  afterAll(async () => {
    await t?.app.close();
    await db?.drop();
  });

  beforeEach(() => cache.areas.splice(0));

  it('only content roles reach the endpoints; citizens and unit staff are refused', async () => {
    await http().get('/api/v1/admin/markets').expect(401);
    await http().get('/api/v1/admin/markets').set((await staff('STAFF')).auth).expect(403);
    await http().get('/api/v1/admin/announcements').set((await staff('UNIT_MANAGER')).auth).expect(403);
    const citizen = await db.prisma.user.create({ data: { phoneE164: '+905340000001', fullName: '[ÖRNEK] V' } });
    await http()
      .get('/api/v1/admin/gallery')
      .set({ Authorization: `Bearer ${jwt.sign({ sub: citizen.id, role: 'CITIZEN', typ: 'citizen' })}` })
      .expect(401);
    await http().get('/api/v1/admin/emergency-contacts').set((await staff('ADMIN')).auth).expect(200);
  });

  it('market: create, weekly rule, exception → visible on the public endpoints, each write audited', async () => {
    const nb = await db.prisma.neighborhood.create({ data: { name: '[ÖRNEK] Pazar Mahallesi' } });
    const created = await http()
      .post('/api/v1/admin/markets')
      .set(editor)
      .send({
        name: '[ÖRNEK] Pazar',
        neighborhoodId: nb.id,
        address: '[ÖRNEK] Pazar yeri adresi',
        source: '[ÖRNEK] test',
        sourceCheckedOn: today,
      })
      .expect(201);
    const marketId = b(created).id;
    expect(created.body).toMatchObject({ active: true, schedule: [], exceptions: [] });

    // Public side says "not configured" until a weekly rule exists (K-051).
    expect(b(await http().get('/api/v1/markets/today').expect(200)).configured).toBe(false);

    const weekday = (new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7;
    const withRule = await http()
      .post(`/api/v1/admin/markets/${marketId}/schedule`)
      .set(editor)
      .send({ weekday, opensAt: '08:00', closesAt: '18:00', activeFrom: addDays(today, -30), activeTo: null })
      .expect(201);
    expect(b(withRule).schedule).toEqual([
      expect.objectContaining({ weekday, opensAt: '08:00', closesAt: '18:00', activeFrom: addDays(today, -30), activeTo: null }),
    ]);
    await http()
      .post(`/api/v1/admin/markets/${marketId}/schedule`)
      .set(editor)
      .send({ weekday, opensAt: '09:00', closesAt: '17:00', activeFrom: addDays(today, -30) })
      .expect(409)
      .expect((r) => expect(b(r).code).toBe('MARKET_RULE_EXISTS'));

    const pub = await http().get('/api/v1/markets/today').expect(200);
    expect(b(pub).configured).toBe(true);
    expect(JSON.stringify(pub.body)).toContain('[ÖRNEK] Pazar');

    const exc = await http()
      .post(`/api/v1/admin/markets/${marketId}/exceptions`)
      .set(editor)
      .send({ date: today, type: 'MOVED', note: 'Yol çalışması nedeniyle taşındı', movedAddress: '[ÖRNEK] Yeni yer' })
      .expect(201);
    expect(b(exc).exceptions).toEqual([expect.objectContaining({ date: today, type: 'MOVED', movedAddress: '[ÖRNEK] Yeni yer' })]);
    await http()
      .post(`/api/v1/admin/markets/${marketId}/exceptions`)
      .set(editor)
      .send({ date: today, type: 'CANCELLED', note: 'İkinci kayıt' })
      .expect(409)
      .expect((r) => expect(b(r).code).toBe('MARKET_EXCEPTION_EXISTS'));
    expect(JSON.stringify((await http().get('/api/v1/markets/today').expect(200)).body)).toContain('[ÖRNEK] Yeni yer');

    // Change the move into a cancellation: the move address is cleared.
    const excId = b(exc).exceptions[0].id;
    const changed = await http()
      .patch(`/api/v1/admin/market-exceptions/${excId}`)
      .set(editor)
      .send({ type: 'CANCELLED', note: 'Bayram nedeniyle kurulmayacak' })
      .expect(200);
    expect(b(changed).exceptions[0]).toMatchObject({ type: 'CANCELLED', movedAddress: null });

    await http().delete(`/api/v1/admin/market-exceptions/${excId}`).set(editor).expect(204);
    await http().delete(`/api/v1/admin/market-schedules/${b(withRule).schedule[0].id}`).set(editor).expect(204);
    await http().patch(`/api/v1/admin/markets/${marketId}`).set(editor).send({ active: false }).expect(200);

    expect(cache.areas.every((a) => a === 'markets')).toBe(true);
    expect(cache.areas).toHaveLength(7);
    const created1 = await audits('MARKET_CREATED');
    expect(created1).toHaveLength(1);
    expect(created1[0]).toMatchObject({ actorId: editorId, entity: 'market', entityId: marketId });
    expect((await audits('MARKET_EXCEPTION_UPDATED'))[0].diff).toMatchObject({
      before: { type: 'MOVED', movedAddress: '[ÖRNEK] Yeni yer' },
      after: { type: 'CANCELLED', movedAddress: null },
    });
    expect(await audits('MARKET_UPDATED')).toHaveLength(1);
  });

  it('market validation: invalid times, unknown neighborhood, half coordinates, future source date', async () => {
    const base = { name: '[ÖRNEK] P2', address: '[ÖRNEK] adres 2', source: 'x test', sourceCheckedOn: today };
    await http().post('/api/v1/admin/markets').set(editor).send({ ...base, sourceCheckedOn: addDays(today, 1) }).expect(400);
    await http().post('/api/v1/admin/markets').set(editor).send({ ...base, lat: 40.2 }).expect(400);
    await http()
      .post('/api/v1/admin/markets')
      .set(editor)
      .send({ ...base, neighborhoodId: '0190a000-0000-7000-8000-000000000000' })
      .expect(400)
      .expect((r) => expect(b(r).code).toBe('NEIGHBORHOOD_NOT_FOUND'));
    await http().post('/api/v1/admin/markets').set(editor).send({ ...base, source: undefined }).expect(400);
    const m = await http().post('/api/v1/admin/markets').set(editor).send(base).expect(201);
    await http()
      .post(`/api/v1/admin/markets/${b(m).id}/schedule`)
      .set(editor)
      .send({ weekday: 1, opensAt: '18:00', closesAt: '08:00', activeFrom: today })
      .expect(400);
    await http()
      .post(`/api/v1/admin/markets/${b(m).id}/exceptions`)
      .set(editor)
      .send({ date: today, type: 'TIME_CHANGED', note: 'Kısa gün', newOpensAt: '08:00' })
      .expect(400)
      .expect((r) => expect(b(r).details.fields).toEqual(['newClosesAt']));
    await http().get('/api/v1/admin/markets/0190a000-0000-7000-8000-000000000000').set(editor).expect(404);
  });

  it('announcements: scheduled/live state, push request and withdrawal, soft delete hides it publicly', async () => {
    const nb = await db.prisma.neighborhood.create({ data: { name: '[ÖRNEK] Duyuru Mahallesi' } });
    const start = new Date(Date.now() - 60_000).toISOString();
    const a = await http()
      .post('/api/v1/admin/announcements')
      .set(editor)
      .send({
        title: '[ÖRNEK] Su kesintisi',
        body: '[ÖRNEK] Açıklama',
        type: 'OUTAGE',
        publishStartAt: start,
        targetNeighborhoodIds: [nb.id, nb.id],
        requestPush: true,
      })
      .expect(201);
    expect(a.body).toMatchObject({ state: 'LIVE', targetNeighborhoodIds: [nb.id], pushSentAt: null });
    expect(b(a).pushRequestedAt).not.toBeNull();
    expect(b(await http().get('/api/v1/announcements').expect(200)).items.map((i) => i.id)).toContain(b(a).id);

    const later = await http()
      .post('/api/v1/admin/announcements')
      .set(editor)
      .send({ title: '[ÖRNEK] Etkinlik', body: 'x', type: 'EVENT', publishStartAt: new Date(Date.now() + 86_400_000).toISOString() })
      .expect(201);
    expect(later.body).toMatchObject({ state: 'SCHEDULED', pushRequestedAt: null, targetNeighborhoodIds: [] });

    // Withdraw a push not yet sent; once sent it cannot be withdrawn.
    const withdrawn = await http().patch(`/api/v1/admin/announcements/${b(a).id}`).set(editor).send({ requestPush: false }).expect(200);
    expect(b(withdrawn).pushRequestedAt).toBeNull();
    await http().patch(`/api/v1/admin/announcements/${b(a).id}`).set(editor).send({ requestPush: true }).expect(200);
    await db.prisma.announcement.update({ where: { id: b(a).id }, data: { pushSentAt: new Date() } });
    await http()
      .patch(`/api/v1/admin/announcements/${b(a).id}`)
      .set(editor)
      .send({ requestPush: false })
      .expect(409)
      .expect((r) => expect(b(r).code).toBe('ANNOUNCEMENT_PUSH_SENT'));

    await http()
      .patch(`/api/v1/admin/announcements/${b(a).id}`)
      .set(editor)
      .send({ publishEndAt: new Date(Date.parse(start) - 1000).toISOString() })
      .expect(400)
      .expect((r) => expect(b(r).code).toBe('DATE_RANGE_INVALID'));
    await http()
      .post('/api/v1/admin/announcements')
      .set(editor)
      .send({ title: 'Yerel saat', body: 'x', type: 'ANNOUNCEMENT', publishStartAt: '2026-12-08T09:00' })
      .expect(400);

    const list = await http().get('/api/v1/admin/announcements?type=OUTAGE').set(editor).expect(200);
    expect(list.body).toMatchObject({ total: 1, page: 1 });

    await http().delete(`/api/v1/admin/announcements/${b(a).id}`).set(editor).expect(204);
    await http().get(`/api/v1/announcements/${b(a).id}`).expect(404);
    await http().get(`/api/v1/admin/announcements/${b(a).id}`).set(editor).expect(404);
    expect(cache.areas.every((x) => x === 'announcements')).toBe(true);
    expect(await audits('ANNOUNCEMENT_DELETED')).toHaveLength(1);
  });

  it('emergency contacts: source and check date required; a new number needs a new check date', async () => {
    await http()
      .post('/api/v1/admin/emergency-contacts')
      .set(editor)
      .send({ name: '[ÖRNEK] Hat', number: '112', category: 'ACIL' })
      .expect(400);
    const c = await http()
      .post('/api/v1/admin/emergency-contacts')
      .set(editor)
      .send({ name: '[ÖRNEK] Hat', number: '112', category: 'ACIL', source: '[ÖRNEK] kaynak', sourceCheckedOn: today })
      .expect(201);
    expect(c.body).toMatchObject({ number: '112', sortOrder: 0, source: '[ÖRNEK] kaynak' });

    await http()
      .patch(`/api/v1/admin/emergency-contacts/${b(c).id}`)
      .set(editor)
      .send({ number: '113' })
      .expect(400)
      .expect((r) => expect(b(r).details.fields).toEqual(['sourceCheckedOn']));
    // Renaming does not need a new check; a PATCH without sortOrder keeps it.
    await http().patch(`/api/v1/admin/emergency-contacts/${b(c).id}`).set(editor).send({ sortOrder: 5 }).expect(200);
    const renamed = await http().patch(`/api/v1/admin/emergency-contacts/${b(c).id}`).set(editor).send({ name: '[ÖRNEK] Hat 2' }).expect(200);
    expect(renamed.body).toMatchObject({ name: '[ÖRNEK] Hat 2', sortOrder: 5 });
    await http()
      .patch(`/api/v1/admin/emergency-contacts/${b(c).id}`)
      .set(editor)
      .send({ number: '113', sourceCheckedOn: today })
      .expect(200);
    expect((await http().get('/api/v1/emergency-contacts').expect(200)).body).toEqual([
      expect.objectContaining({ id: b(c).id, number: '113' }),
    ]);
    await http().delete(`/api/v1/admin/emergency-contacts/${b(c).id}`).set(editor).expect(204);
    expect((await http().get('/api/v1/emergency-contacts').expect(200)).body).toEqual([]);
    expect(await audits('EMERGENCY_CONTACT_DELETED')).toHaveLength(1);
  });

  it('neighborhoods: unique names; muhtar changes need a fresh check date', async () => {
    const n = await http()
      .post('/api/v1/admin/neighborhoods')
      .set(editor)
      .send({ name: '[ÖRNEK] Yeni Mahalle', muhtarName: '[ÖRNEK] Muhtar', source: '[ÖRNEK] kaynak', sourceCheckedOn: today })
      .expect(201);
    await http()
      .post('/api/v1/admin/neighborhoods')
      .set(editor)
      .send({ name: '[ÖRNEK] Yeni Mahalle', source: '[ÖRNEK] kaynak', sourceCheckedOn: today })
      .expect(409)
      .expect((r) => expect(b(r).code).toBe('NEIGHBORHOOD_NAME_TAKEN'));
    await http().patch(`/api/v1/admin/neighborhoods/${b(n).id}`).set(editor).send({ muhtarPhone: '0224 000 00 00' }).expect(400);
    const upd = await http()
      .patch(`/api/v1/admin/neighborhoods/${b(n).id}`)
      .set(editor)
      .send({ muhtarPhone: '0224 000 00 00', sourceCheckedOn: today })
      .expect(200);
    expect(b(upd).muhtarPhone).toBe('0224 000 00 00');
    const pub = await http().get('/api/v1/neighborhoods').expect(200);
    const mine = (pub.body as { id: string; muhtar: { name: string } | null }[]).find((x) => x.id === b(n).id);
    expect(mine?.muhtar?.name).toBe('[ÖRNEK] Muhtar');
  });

  it('gallery: upload strips GPS EXIF, requires photographer and license proof, delete removes the file', async () => {
    const upload = (fields: Record<string, string>, file: Buffer | null = jpg) => {
      let r = http().post('/api/v1/admin/gallery').set(editor);
      for (const [k, v] of Object.entries(fields)) r = r.field(k, v);
      if (file) r = r.attach('photo', file, 'x.jpg');
      return r;
    };
    const ok = { title: '[ÖRNEK] Manzara', photographer: '[ÖRNEK] Fotoğrafçı', license: 'OWN_WORK' };

    await upload({ ...ok, photographer: '' }).expect(400);
    await upload({ ...ok, license: 'MUNICIPALITY_PERMISSION' })
      .expect(400)
      .expect((r) => expect(b(r).details.fields).toEqual(['licenseNote']));
    await upload({ ...ok, license: 'CC_BY' }).expect(400);
    await upload(ok, gif).expect(415);
    await upload(ok, null).expect(400);

    const p = await upload({ ...ok, sortOrder: '3', lat: '40.2', lng: '29.2', locationName: '' }).expect(201);
    expect(p.body).toMatchObject({ title: '[ÖRNEK] Manzara', sortOrder: 3, active: true, lat: 40.2, locationName: null });
    expect(b(p).previewUrl).toMatch(/^memory:\/\/gallery\//);
    const [key] = [...storage.objects.keys()].filter((k) => k.startsWith('gallery/'));
    const stored = storage.objects.get(key)!.body;
    expect(stored.includes(Buffer.from('Exif'))).toBe(false);
    expect(stored.length).toBeLessThan(jpg.length);

    const pub = await http().get('/api/v1/gallery').expect(200);
    expect(pub.body).toEqual([expect.objectContaining({ id: b(p).id, photographer: '[ÖRNEK] Fotoğrafçı', license: 'OWN_WORK' })]);

    await http().patch(`/api/v1/admin/gallery/${b(p).id}`).set(editor).send({ license: 'CC0' }).expect(400);
    await http().patch(`/api/v1/admin/gallery/${b(p).id}`).set(editor).send({ active: false }).expect(200);
    expect((await http().get('/api/v1/gallery').expect(200)).body).toEqual([]);

    await http().delete(`/api/v1/admin/gallery/${b(p).id}`).set(editor).expect(204);
    expect(storage.objects.has(key)).toBe(false);
    expect(cache.areas.every((a) => a === 'gallery')).toBe(true);
    expect(await audits('GALLERY_PHOTO_ADDED')).toHaveLength(1);
  });
});

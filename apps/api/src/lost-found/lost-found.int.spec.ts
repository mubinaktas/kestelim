import { JwtService } from '@nestjs/jwt';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import request from 'supertest';
import type { Role } from '../auth/auth.types';
import { AccountService } from '../account/account.service';
import { RetentionService } from '../account/retention.service';
import { InMemoryObjectStorage, ObjectStorage } from '../storage/object-storage';
import { createDbTestApp, TestApp } from '../testing/app';
import { createTestDatabase, describeDb, TestDatabase } from '../testing/db';
import { CommunityMediaScanRepository } from '../community-media/community-media-scan.repository';
import { LostFoundService } from './lost-found.service';

const FIXTURES = path.resolve(__dirname, '../complaints/media/fixtures');

// Several requests per test; leave room when the whole suite runs in parallel.
jest.setTimeout(30_000);

describeDb('Lost & found on real PostgreSQL (moderation, privacy, IDOR, KVKK)', () => {
  let db: TestDatabase;
  let t: TestApp;
  const storage = new InMemoryObjectStorage();
  let editor: Record<string, string>;
  let officer: Record<string, string>;
  const http = () => request(t.app.getHttpServer());
  let seq = 0;
  let key = 0;

  async function staff(role: Role) {
    const u = await db.prisma.user.create({ data: { role, fullName: `[ÖRNEK] ${role}` } });
    return { Authorization: `Bearer ${t.app.get(JwtService).sign({ sub: u.id, role, typ: 'staff' })}` };
  }
  async function citizen() {
    seq += 1;
    const u = await db.prisma.user.create({ data: { phoneE164: `+90538${String(seq).padStart(7, '0')}`, fullName: `[ÖRNEK] V${seq}` } });
    return { id: u.id, h: { Authorization: `Bearer ${t.app.get(JwtService).sign({ sub: u.id, role: 'CITIZEN', typ: 'citizen' })}` } };
  }
  const today = () => new Date().toISOString().slice(0, 10);
  const body = (over: Record<string, unknown> = {}) => ({
    kind: 'LOST',
    category: 'WALLET',
    title: '[ÖRNEK] Siyah cüzdan',
    description: '[ÖRNEK] Çarşıda siyah deri cüzdan kayboldu.',
    eventDate: today(),
    ...over,
  });
  const post = (h: Record<string, string>, over: Record<string, unknown> = {}) => {
    key += 1;
    return http().post('/api/v1/lost-found').set(h).set('Idempotency-Key', `key-${String(key).padStart(8, '0')}`).send(body(over));
  };

  beforeAll(async () => {
    db = await createTestDatabase();
    t = await createDbTestApp(db.url, {}, [[ObjectStorage, storage]]);
    editor = await staff('CONTENT_EDITOR');
    officer = await staff('STAFF');
  }, 90_000);

  afterAll(async () => {
    await t?.app.close();
    await db?.drop();
  });

  it('a clean post is published at once; the phone is only given to signed-in citizens', async () => {
    const a = await citizen();
    const b = await citizen();
    const res = await post(a.h, { contactPhone: '0532 123 45 67' }).expect(201);
    const id = (res.body as { id: string; status: string }).id;
    expect((res.body as { status: string }).status).toBe('PUBLISHED');

    const list = (await http().get('/api/v1/lost-found').expect(200)).body as { items: { id: string; hasContact: boolean }[]; total: number };
    expect(list.items.map((i) => i.id)).toContain(id);
    expect(JSON.stringify(list)).not.toContain('5321234567');
    const detail = await http().get(`/api/v1/lost-found/${id}`).expect(200);
    expect(JSON.stringify(detail.body)).not.toContain('5321234567');

    await http().get(`/api/v1/lost-found/${id}/contact`).expect(401);
    expect((await http().get(`/api/v1/lost-found/${id}/contact`).set(b.h).expect(200)).body).toEqual({ phone: '+905321234567' });
  });

  it('retrying with the same Idempotency-Key does not create a second post; key is required', async () => {
    const a = await citizen();
    await http().post('/api/v1/lost-found').set(a.h).send(body()).expect(400);
    const k = 'retry-key-0001';
    const first = await http().post('/api/v1/lost-found').set(a.h).set('Idempotency-Key', k).send(body()).expect(201);
    const second = await http().post('/api/v1/lost-found').set(a.h).set('Idempotency-Key', k).send(body()).expect(200);
    expect((second.body as { id: string }).id).toBe((first.body as { id: string }).id);
    expect(await db.prisma.lostFoundPost.count({ where: { userId: a.id } })).toBe(1);
  });

  it('validates date, phone and the open-post limit', async () => {
    const a = await citizen();
    await post(a.h, { eventDate: '2999-01-01' }).expect(400);
    await post(a.h, { eventDate: '2020-01-01' }).expect(400);
    await post(a.h, { contactPhone: '12345' }).expect(400);
    await post(a.h, { title: 'ab' }).expect(400);
    for (let i = 0; i < 5; i += 1) await post(a.h).expect(201);
    expect((await post(a.h).expect(409)).body).toMatchObject({ code: 'LOST_FOUND_LIMIT' });
  });

  it('insults or personal data hold the post for a moderator; approve / reject with audit', async () => {
    const a = await citizen();
    const held = (await post(a.h, { description: '[ÖRNEK] Bulan beni arasın 0532 111 22 33' }).expect(201)).body as { id: string; status: string; moderationReasons: string[] };
    expect(held.status).toBe('PENDING_REVIEW');
    expect(held.moderationReasons).toContain('PERSONAL_DATA');
    await http().get(`/api/v1/lost-found/${held.id}`).expect(404);

    await http().get('/api/v1/admin/lost-found?status=PENDING_REVIEW').expect(401);
    await http().get('/api/v1/admin/lost-found?status=PENDING_REVIEW').set(a.h).expect(401); // citizen token on a panel route
    await http().get('/api/v1/admin/lost-found?status=PENDING_REVIEW').set(officer).expect(403);
    const queue = (await http().get('/api/v1/admin/lost-found?status=PENDING_REVIEW').set(editor).expect(200)).body as { items: { id: string }[] };
    expect(queue.items.map((i) => i.id)).toContain(held.id);

    await http().post(`/api/v1/admin/lost-found/${held.id}/approve`).set(editor).expect(200);
    await http().get(`/api/v1/lost-found/${held.id}`).expect(200);
    await http().post(`/api/v1/admin/lost-found/${held.id}/approve`).set(editor).expect(409);

    const second = (await post(a.h, { description: '[ÖRNEK] Telefonum 0533 222 33 44' }).expect(201)).body as { id: string };
    await http().post(`/api/v1/admin/lost-found/${second.id}/reject`).set(editor).send({ reason: 'Kişisel bilgi var' }).expect(200);
    const mine = (await http().get('/api/v1/me/lost-found').set(a.h).expect(200)).body as { id: string; status: string; rejectionReason: string | null }[];
    expect(mine.find((m) => m.id === second.id)).toMatchObject({ status: 'REJECTED', rejectionReason: 'Kişisel bilgi var' });
    const audit = await db.prisma.auditLog.findMany({ where: { entity: 'lost_found_post', entityId: { in: [held.id, second.id] } } });
    expect(audit.map((x) => x.action).sort()).toEqual(['LOST_FOUND_APPROVED', 'LOST_FOUND_REJECTED']);
  });

  it('panel list filters by neighborhood (K-118); the public list did already', async () => {
    const [h1, h2] = await Promise.all([
      db.prisma.neighborhood.create({ data: { name: '[ÖRNEK] Süzgeç Mahalle 1' } }),
      db.prisma.neighborhood.create({ data: { name: '[ÖRNEK] Süzgeç Mahalle 2' } }),
    ]);
    const a = await citizen();
    const b = await citizen();
    const p1 = (await post(a.h, { neighborhoodId: h1.id }).expect(201)).body as { id: string };
    const p2 = (await post(b.h, { neighborhoodId: h2.id }).expect(201)).body as { id: string };

    const ids = async (url: string, h?: Record<string, string>) => {
      const req = http().get(url);
      if (h) req.set(h);
      return ((await req.expect(200)).body as { items: { id: string }[] }).items.map((i) => i.id);
    };
    const admin1 = await ids(`/api/v1/admin/lost-found?neighborhoodId=${h1.id}`, editor);
    expect(admin1).toContain(p1.id);
    expect(admin1).not.toContain(p2.id);
    expect(await ids(`/api/v1/admin/lost-found?neighborhoodId=${h2.id}`, editor)).toEqual([p2.id]);
    expect(await ids('/api/v1/admin/lost-found', editor)).toEqual(expect.arrayContaining([p1.id, p2.id]));
    expect(await ids(`/api/v1/lost-found?neighborhoodId=${h1.id}`)).toEqual([p1.id]);
    await http().get('/api/v1/admin/lost-found?neighborhoodId=not-a-uuid').set(editor).expect(400);
  });

  it('IDOR: only the author may close; others get 404 and nothing changes', async () => {
    const a = await citizen();
    const b = await citizen();
    const id = ((await post(a.h).expect(201)).body as { id: string }).id;
    await http().post(`/api/v1/lost-found/${id}/close`).set(b.h).send({ reason: 'RESOLVED' }).expect(404);
    expect((await db.prisma.lostFoundPost.findUniqueOrThrow({ where: { id } })).status).toBe('PUBLISHED');
    expect((await http().get('/api/v1/me/lost-found').set(b.h).expect(200)).body).toEqual([]);
    await http().post(`/api/v1/lost-found/${id}/close`).set(a.h).send({ reason: 'RESOLVED' }).expect(200);
    await http().post(`/api/v1/lost-found/${id}/close`).set(a.h).send({ reason: 'RESOLVED' }).expect(409);
    const closed = (await http().get(`/api/v1/lost-found/${id}`).expect(200)).body as { status: string; closeReason: string };
    expect(closed).toMatchObject({ status: 'CLOSED', closeReason: 'RESOLVED' });
  });

  it('photos: metadata is stripped, stored privately, purged on close and on staff removal', async () => {
    const a = await citizen();
    const upload = (k: string, file: Buffer, name: string, type: string) =>
      http()
        .post('/api/v1/lost-found')
        .set(a.h)
        .set('Idempotency-Key', k)
        .field('kind', 'FOUND')
        .field('category', 'KEYS')
        .field('title', '[ÖRNEK] Anahtarlık')
        .field('description', '[ÖRNEK] Parkta anahtarlık bulundu.')
        .field('eventDate', today())
        .attach('photos', file, { filename: name, contentType: type });

    await upload('photo-key-0000', Buffer.from('<svg/>'), 'a.svg', 'image/svg+xml').expect(415);

    const res = await upload('photo-key-0001', readFileSync(path.join(FIXTURES, 'with-gps.jpg')), 'a.jpg', 'image/jpeg').expect(201);
    const created = res.body as { id: string; photos: { url: string | null }[] };
    expect(created.photos).toHaveLength(1);
    const stored = [...storage.objects.entries()].filter(([k]) => k.startsWith(`lost-found/${created.id}/`));
    expect(stored).toHaveLength(1);
    expect(stored[0][1].body.includes('ORNEK-KAMERA')).toBe(false); // EXIF maker/model gone
    expect(stored[0][1].body.includes('Exif')).toBe(false);

    // An infected photo is never shown.
    await db.prisma.communityMedia.updateMany({ where: { lostFoundPostId: created.id }, data: { scanStatus: 'INFECTED' } });
    expect(((await http().get(`/api/v1/lost-found/${created.id}`).expect(200)).body as { photos: unknown[] }).photos).toEqual([]);
    await db.prisma.communityMedia.updateMany({ where: { lostFoundPostId: created.id }, data: { scanStatus: 'CLEAN' } });

    await http().post(`/api/v1/lost-found/${created.id}/close`).set(a.h).send({ reason: 'WITHDRAWN' }).expect(200);
    expect([...storage.objects.keys()].filter((k) => k.startsWith(`lost-found/${created.id}/`))).toEqual([]);
    expect(await db.prisma.communityMedia.count({ where: { lostFoundPostId: created.id } })).toBe(0);

    const again = (await upload('photo-key-0002', readFileSync(path.join(FIXTURES, 'with-exif.webp')), 'b.webp', 'image/webp').expect(201)).body as { id: string };
    await http().post(`/api/v1/admin/lost-found/${again.id}/remove`).set(editor).send({ note: 'Uygunsuz' }).expect(200);
    expect([...storage.objects.keys()].filter((k) => k.startsWith(`lost-found/${again.id}/`))).toEqual([]);
    await http().get(`/api/v1/lost-found/${again.id}`).expect(404);
  });

  it('KVKK: export lists my posts; deleting the account takes them down; anonymization clears text and phone', async () => {
    const a = await citizen();
    const id = ((await post(a.h, { contactPhone: '0532 123 45 67' }).expect(201)).body as { id: string }).id;
    const exported = (await http().get('/api/v1/me/export').set(a.h).expect(200)).body as { lostFoundPosts: { id: string; contactPhone: string | null }[] };
    expect(exported.lostFoundPosts).toEqual([expect.objectContaining({ id, contactPhone: '+905321234567' })]);

    await http().delete('/api/v1/me').set(a.h).expect(204);
    const down = await db.prisma.lostFoundPost.findUniqueOrThrow({ where: { id } });
    expect(down).toMatchObject({ status: 'CLOSED', closeReason: 'WITHDRAWN', contactPhone: null });
    await http().get(`/api/v1/lost-found/${id}`).expect(404);

    await db.prisma.user.update({ where: { id: a.id }, data: { deletedAt: new Date(Date.now() - 31 * 86_400_000) } });
    await t.app.get(RetentionService).run();
    const gone = await db.prisma.lostFoundPost.findUniqueOrThrow({ where: { id } });
    expect(gone).toMatchObject({ userId: null, title: '[silindi]', placeText: null, idempotencyKey: null });
    expect(t.app.get(AccountService)).toBeDefined();
  });

  it('the sweep expires old posts and keeps fresh ones', async () => {
    const a = await citizen();
    const old = ((await post(a.h).expect(201)).body as { id: string }).id;
    const fresh = ((await post(a.h).expect(201)).body as { id: string }).id;
    await db.prisma.lostFoundPost.update({ where: { id: old }, data: { expiresAt: new Date(Date.now() - 1000) } });
    await http().get(`/api/v1/lost-found/${old}`).expect(404); // expired is never shown, even before the sweep
    expect((await t.app.get(LostFoundService).sweep()).expired).toBeGreaterThanOrEqual(1);
    expect((await db.prisma.lostFoundPost.findUniqueOrThrow({ where: { id: old } })).closeReason).toBe('EXPIRED');
    expect((await db.prisma.lostFoundPost.findUniqueOrThrow({ where: { id: fresh } })).status).toBe('PUBLISHED');
  });

  it('community photos feed the same scan queue as complaint photos', async () => {
    const a = await citizen();
    const id = ((await post(a.h).expect(201)).body as { id: string }).id;
    const m = await db.prisma.communityMedia.create({ data: { lostFoundPostId: id, fileKey: `lost-found/${id}/x.jpg`, mime: 'image/jpeg', size: 1 } });
    const repo = t.app.get(CommunityMediaScanRepository);
    expect((await repo.nextBatch(['PENDING'], 5, 50)).map((x) => x.id)).toContain(m.id);
    await repo.complete(m.id, 'CLEAN', null, new Date());
    expect((await repo.nextBatch(['PENDING'], 5, 50)).map((x) => x.id)).not.toContain(m.id);
    await repo.fail(m.id, true, new Date());
    expect((await db.prisma.communityMedia.findUniqueOrThrow({ where: { id: m.id } })).scanStatus).toBe('FAILED');
  });
});

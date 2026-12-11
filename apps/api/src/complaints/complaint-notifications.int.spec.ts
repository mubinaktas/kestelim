import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { PushSender, RecordingPushSender } from '../notifications/push-sender';
import { createDbTestApp, TestApp } from '../testing/app';
import { createTestDatabase, describeDb, TestDatabase } from '../testing/db';

interface Item {
  id: string;
  trackingNo: string;
  hasUpdate: boolean;
}

describeDb('Complaint notifications: push + in-app mark on real PostgreSQL (K-082)', () => {
  let db: TestDatabase;
  let t: TestApp;
  let jwt: JwtService;
  const push = new RecordingPushSender();
  const http = () => request(t.app.getHttpServer());
  let categoryId: string;
  let admin: Record<string, string>;
  let seq = 0;

  async function citizen(notifPrefs: Record<string, boolean> = {}) {
    seq += 1;
    const u = await db.prisma.user.create({
      data: {
        phoneE164: `+90535${String(seq).padStart(7, '0')}`,
        fullName: '[ÖRNEK] Vatandaş',
        notifPrefs,
        devices: { create: { installationId: `inst-n-${seq}-xxxx`, platform: 'ANDROID', fcmToken: `tok-n-${seq}` } },
      },
    });
    return { id: u.id, token: `tok-n-${seq}`, auth: { Authorization: `Bearer ${jwt.sign({ sub: u.id, role: 'CITIZEN', typ: 'citizen' })}` } };
  }

  async function complaintOf(c: { auth: Record<string, string> }) {
    const res = await http()
      .post('/api/v1/complaints')
      .set(c.auth)
      .set('Idempotency-Key', randomUUID())
      .send({ categoryId, title: '[ÖRNEK] Lamba yanmıyor', description: '[ÖRNEK] Sokak lambası iki gündür yanmıyor.', lat: 40.2, lng: 29.21 })
      .expect(201);
    return (res.body as { complaint: Item }).complaint;
  }

  const mine = async (c: { auth: Record<string, string> }) =>
    ((await http().get('/api/v1/complaints/mine').set(c.auth).expect(200)).body as { items: Item[] }).items;

  beforeAll(async () => {
    db = await createTestDatabase();
    t = await createDbTestApp(db.url, {}, [[PushSender, push]]);
    jwt = t.app.get(JwtService);
    categoryId = (await db.prisma.complaintCategory.create({ data: { slug: 'aydinlatma', name: '[ÖRNEK] Aydınlatma' } })).id;
    const a = await db.prisma.user.create({ data: { role: 'ADMIN', fullName: '[ÖRNEK] Admin' } });
    admin = { Authorization: `Bearer ${jwt.sign({ sub: a.id, role: 'ADMIN', typ: 'staff' })}` };
  }, 90_000);

  afterAll(async () => {
    await t?.app.close();
    await db?.drop();
  });

  beforeEach(() => push.sent.splice(0));

  it('a status change pushes to the citizen (no complaint text) and marks the complaint until opened', async () => {
    const c = await citizen();
    const item = await complaintOf(c);
    expect((await mine(c))[0].hasUpdate).toBe(false);

    await http().post(`/api/v1/admin/complaints/${item.id}/status`).set(admin).send({ to: 'IN_PROGRESS' }).expect(200);

    expect(push.sent).toHaveLength(1);
    const { tokens, message } = push.sent[0];
    expect(tokens).toEqual([c.token]);
    expect(message.title).toBe('Bildiriminiz güncellendi');
    expect(message.body).toContain(item.trackingNo);
    expect(message.body).toContain('Üzerinde çalışılıyor');
    expect(JSON.stringify(message)).not.toContain('Lamba');
    expect(message.data).toEqual({ type: 'complaint', id: item.id, trackingNo: item.trackingNo });

    expect((await mine(c))[0].hasUpdate).toBe(true);
    await http().get(`/api/v1/complaints/${item.trackingNo}`).set(c.auth).expect(200);
    expect((await mine(c))[0].hasUpdate).toBe(false);

    // A reply is a notice too; the mark comes back.
    await http().post(`/api/v1/admin/complaints/${item.id}/replies`).set(admin).send({ text: '[ÖRNEK] Ekip yönlendirildi.' }).expect(200);
    expect(push.sent[1].message.title).toBe('Belediyeden yanıt var');
    expect((await mine(c))[0].hasUpdate).toBe(true);
  });

  it('respects the complaintUpdates setting for push, but still marks the complaint in the app', async () => {
    const quiet = await citizen({ complaintUpdates: false });
    const item = await complaintOf(quiet);
    await http().post(`/api/v1/admin/complaints/${item.id}/status`).set(admin).send({ to: 'IN_PROGRESS' }).expect(200);
    expect(push.sent).toEqual([]);
    expect((await mine(quiet))[0].hasUpdate).toBe(true);
  });

  it("another citizen opening nothing of theirs does not clear someone else's mark", async () => {
    const owner = await citizen();
    const other = await citizen();
    const item = await complaintOf(owner);
    await http().post(`/api/v1/admin/complaints/${item.id}/status`).set(admin).send({ to: 'IN_PROGRESS' }).expect(200);
    await http().get(`/api/v1/complaints/${item.trackingNo}`).set(other.auth).expect(404);
    expect((await mine(owner))[0].hasUpdate).toBe(true);
  });
});

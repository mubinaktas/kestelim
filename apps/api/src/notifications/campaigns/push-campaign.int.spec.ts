import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import type { Role } from '../../auth/auth.types';
import { createDbTestApp, TestApp } from '../../testing/app';
import { createTestDatabase, describeDb, TestDatabase } from '../../testing/db';
import { PushMessage, PushResult, PushSender } from '../push-sender';
import { AUDIENCE_PAGE_USERS } from './campaign-rules';
import { PushCampaignService } from './push-campaign.service';

/** Records sends; can be told to report tokens dead or to fail. */
class FakePush extends PushSender {
  readonly sent: { tokens: string[]; message: PushMessage }[] = [];
  dead = new Set<string>();
  failAfter = Infinity;
  send(tokens: string[], message: PushMessage): Promise<PushResult> {
    if (this.sent.length >= this.failAfter) return Promise.reject(new Error('fcm down'));
    this.sent.push({ tokens, message });
    return Promise.resolve({ sent: tokens.length, invalidTokens: tokens.filter((t) => this.dead.has(t)) });
  }
  tokens(): string[] {
    return this.sent.flatMap((s) => s.tokens);
  }
}

interface View {
  id: string;
  status: string;
  total: number;
  usersTargeted: number;
  report: Record<string, unknown>;
  items: { id: string }[];
}
const body = (r: { body: unknown }) => r.body as View;

describeDb('Notification centre on real PostgreSQL (targeting, settings, batching, report)', () => {
  let db: TestDatabase;
  let t: TestApp;
  let jwt: JwtService;
  let campaigns: PushCampaignService;
  const push = new FakePush();
  const http = () => request(t.app.getHttpServer());
  let seq = 0;
  let mahA: string;
  let mahB: string;
  let unitA: string;
  let unitB: string;

  async function staff(role: Role, unitIds: string[] = []) {
    const u = await db.prisma.user.create({
      data: { role, fullName: `[ÖRNEK] ${role}`, staffUnits: { create: unitIds.map((unitId) => ({ unitId })) } },
    });
    return { Authorization: `Bearer ${jwt.sign({ sub: u.id, role, typ: 'staff' })}` };
  }

  async function citizen(opts: { mah?: string; prefs?: Record<string, boolean>; devices?: number } = {}) {
    seq += 1;
    const devices = opts.devices ?? 1;
    const u = await db.prisma.user.create({
      data: {
        phoneE164: `+90535${String(seq).padStart(7, '0')}`,
        fullName: '[ÖRNEK] Vatandaş',
        neighborhoodId: opts.mah ?? null,
        notifPrefs: opts.prefs ?? {},
        devices: {
          create: Array.from({ length: devices }, (_, i) => ({ installationId: `inst-${seq}-${i}-xxxx`, platform: 'ANDROID' as const, fcmToken: `tok-${seq}-${i}` })),
        },
      },
    });
    return u.id;
  }

  async function appointmentFor(userId: string, unitId: string, startsAt: Date) {
    seq += 1;
    const service = await db.prisma.service.create({ data: { unitId, name: `[ÖRNEK] Hizmet ${seq}`, durationMinutes: 20 } });
    const slot = await db.prisma.appointmentSlot.create({
      data: { serviceId: service.id, startsAt, endsAt: new Date(startsAt.getTime() + 20 * 60_000), capacity: 1, bookedCount: 1 },
    });
    await db.prisma.appointment.create({ data: { userId, slotId: slot.id, serviceId: service.id, unitId, code: `C${seq}` } });
  }

  async function wipeCitizens() {
    await db.prisma.pushCampaign.deleteMany({});
    await db.prisma.appointment.deleteMany({});
    await db.prisma.device.deleteMany({});
    await db.prisma.user.deleteMany({ where: { role: 'CITIZEN' } });
  }

  beforeAll(async () => {
    db = await createTestDatabase();
    t = await createDbTestApp(db.url, {}, [[PushSender, push]]);
    jwt = t.app.get(JwtService);
    campaigns = t.app.get(PushCampaignService);
    mahA = (await db.prisma.neighborhood.create({ data: { name: '[ÖRNEK] Mahalle A' } })).id;
    mahB = (await db.prisma.neighborhood.create({ data: { name: '[ÖRNEK] Mahalle B' } })).id;
    unitA = (await db.prisma.unit.create({ data: { name: '[ÖRNEK] Birim A' } })).id;
    unitB = (await db.prisma.unit.create({ data: { name: '[ÖRNEK] Birim B' } })).id;
  }, 90_000);

  afterAll(async () => {
    await t?.app.close();
    await db?.drop();
  });

  beforeEach(async () => {
    push.sent.splice(0);
    push.dead.clear();
    push.failAfter = Infinity;
    await wipeCitizens();
  });

  it('neighbourhood push honours settings: opted-out and device-less people are counted, not sent', async () => {
    const editor = await staff('CONTENT_EDITOR');
    await citizen({ mah: mahA, prefs: { announcements: true }, devices: 2 });
    await citizen({ mah: mahA, prefs: { announcements: true }, devices: 0 });
    await citizen({ mah: mahA }); // default: announcements OFF (K-029)
    await citizen({ mah: mahB, prefs: { announcements: true } });
    const target = { category: 'ANNOUNCEMENT', audience: 'NEIGHBORHOODS', neighborhoodIds: [mahA] };

    const preview = await http().post('/api/v1/admin/notifications/preview').set(editor).send(target).expect(200);
    expect(preview.body).toEqual({ usersTargeted: 3, usersOptedOut: 1, usersNoDevice: 1, devicesTargeted: 2 });
    expect(push.sent).toHaveLength(0);

    const created = await http()
      .post('/api/v1/admin/notifications')
      .set(editor)
      .send({ ...target, title: 'Su kesintisi', body: 'Yarın 10:00-14:00 arası su kesintisi olacak.', linkType: 'announcement' })
      .expect(201);
    expect(body(created).status).toBe('SCHEDULED');

    expect(await campaigns.runDue()).toBe(1);
    expect(push.tokens()).toHaveLength(2);
    expect(push.sent[0].message.data).toMatchObject({ type: 'campaign', campaignId: body(created).id, category: 'ANNOUNCEMENT', link: 'announcement' });

    const report = await http().get(`/api/v1/admin/notifications/${body(created).id}`).set(editor).expect(200);
    expect(body(report).status).toBe('SENT');
    expect(body(report).report).toMatchObject({ usersTargeted: 3, usersOptedOut: 1, usersNoDevice: 1, devicesTargeted: 2, sent: 2, batches: 1 });
    expect(await campaigns.runDue()).toBe(0); // nothing sent twice
    expect(push.tokens()).toHaveLength(2);

    const audit = await db.prisma.auditLog.findFirst({ where: { action: 'PUSH_CAMPAIGN_CREATED', entityId: body(created).id } });
    expect(audit).not.toBeNull();
  });

  it('emergency reaches everyone regardless of settings, and only admins may send it', async () => {
    await citizen();
    await citizen({ prefs: { announcements: false, outages: false } });
    await db.prisma.user.create({ data: { role: 'CONTENT_EDITOR', fullName: '[ÖRNEK] personel', devices: { create: { installationId: 'staff-dev-xxxx', platform: 'IOS', fcmToken: 'staff-tok' } } } });
    const body = { category: 'EMERGENCY', audience: 'ALL', title: 'Deprem uyarısı', body: 'Toplanma alanlarına gidin.', linkType: 'emergency' };

    await http().post('/api/v1/admin/notifications').set(await staff('CONTENT_EDITOR')).send(body).expect(403);
    await http().post('/api/v1/admin/notifications').set(await staff('ADMIN')).send(body).expect(201);
    await campaigns.runDue();
    const citizenTokens = await db.prisma.device.findMany({ where: { user: { role: 'CITIZEN' } }, select: { fcmToken: true } });
    expect(push.tokens().sort()).toEqual(citizenTokens.map((d) => d.fcmToken).sort());
    expect(push.tokens()).toHaveLength(2);
    expect(push.tokens()).not.toContain('staff-tok');
  });

  it('large audiences are paged: 500 users per page, ≤500 tokens per FCM call, cursor advances', async () => {
    const n = AUDIENCE_PAGE_USERS + 20;
    seq += 1;
    const base = seq * 10_000;
    await db.prisma.user.createMany({
      data: Array.from({ length: n }, (_, i) => ({ phoneE164: `+90536${String(base + i).padStart(7, '0')}`, notifPrefs: { events: true } })),
    });
    const users = await db.prisma.user.findMany({ where: { role: 'CITIZEN' }, select: { id: true } });
    await db.prisma.device.createMany({
      data: users.flatMap((u, i) => [
        { userId: u.id, installationId: `bulk-${i}-a`, platform: 'ANDROID' as const, fcmToken: `bulk-${i}-a` },
        { userId: u.id, installationId: `bulk-${i}-b`, platform: 'IOS' as const, fcmToken: `bulk-${i}-b` },
      ]),
    });
    push.dead.add('bulk-3-a');

    const created = await http()
      .post('/api/v1/admin/notifications')
      .set(await staff('CONTENT_EDITOR'))
      .send({ category: 'EVENT', audience: 'ALL', title: 'Kestel şenliği', body: 'Cumartesi meydanda konser var.' })
      .expect(201);
    await campaigns.runDue();

    expect(push.sent.every((s) => s.tokens.length <= 500)).toBe(true);
    expect(push.tokens()).toHaveLength(2 * n);
    expect(new Set(push.tokens()).size).toBe(2 * n);
    const row = await db.prisma.pushCampaign.findUniqueOrThrow({ where: { id: body(created).id } });
    expect(row).toMatchObject({ status: 'SENT', batches: 2, usersTargeted: n, sent: 2 * n, invalidTokens: 1 });
    expect(await db.prisma.device.count({ where: { fcmToken: 'bulk-3-a' } })).toBe(0);
  }, 60_000);

  it('a run that fails mid-way resumes from its cursor without re-sending finished pages', async () => {
    seq += 1;
    const base = seq * 10_000;
    await db.prisma.user.createMany({
      data: Array.from({ length: AUDIENCE_PAGE_USERS + 5 }, (_, i) => ({ phoneE164: `+90537${String(base + i).padStart(7, '0')}`, notifPrefs: { events: true } })),
    });
    const users = await db.prisma.user.findMany({ where: { role: 'CITIZEN' }, select: { id: true } });
    await db.prisma.device.createMany({
      data: users.map((u, i) => ({ userId: u.id, installationId: `r-${i}`, platform: 'ANDROID' as const, fcmToken: `r-${i}` })),
    });
    const created = await http()
      .post('/api/v1/admin/notifications')
      .set(await staff('ADMIN'))
      .send({ category: 'EVENT', audience: 'ALL', title: 'Etkinlik', body: 'Kütüphanede söyleşi var.' })
      .expect(201);

    push.failAfter = 1; // first page goes out, second FCM call fails
    await campaigns.runDue();
    let row = await db.prisma.pushCampaign.findUniqueOrThrow({ where: { id: body(created).id } });
    expect(row).toMatchObject({ status: 'SENDING', batches: 1, sent: AUDIENCE_PAGE_USERS, lastError: 'fcm down' });

    // Not taken over while the heartbeat is fresh; taken over once it is stale.
    push.failAfter = Infinity;
    expect(await campaigns.runDue()).toBe(0);
    await db.prisma.pushCampaign.update({ where: { id: row.id }, data: { heartbeatAt: new Date(Date.now() - 10 * 60_000) } });
    expect(await campaigns.runDue()).toBe(1);
    row = await db.prisma.pushCampaign.findUniqueOrThrow({ where: { id: body(created).id } });
    expect(row).toMatchObject({ status: 'SENT', attempts: 2, sent: AUDIENCE_PAGE_USERS + 5, lastError: null });
    expect(new Set(push.tokens()).size).toBe(push.tokens().length);
  }, 60_000);

  it('scheduled campaigns wait for their time and can be cancelled; past/too-far times are refused', async () => {
    const editor = await staff('CONTENT_EDITOR');
    await citizen({ prefs: { marketDay: true } });
    const msg = { category: 'MARKET_DAY', audience: 'ALL', title: 'Pazar günü', body: 'Bugün pazar kuruluyor.' };
    await http().post('/api/v1/admin/notifications').set(editor).send({ ...msg, scheduledAt: new Date(Date.now() - 3_600_000).toISOString() }).expect(422);
    await http().post('/api/v1/admin/notifications').set(editor).send({ ...msg, scheduledAt: new Date(Date.now() + 40 * 86_400_000).toISOString() }).expect(422);

    const later = await http().post('/api/v1/admin/notifications').set(editor).send({ ...msg, scheduledAt: new Date(Date.now() + 3_600_000).toISOString() }).expect(201);
    expect(await campaigns.runDue()).toBe(0);
    expect(push.sent).toHaveLength(0);

    const cancelled = await http().post(`/api/v1/admin/notifications/${body(later).id}/cancel`).set(editor).expect(200);
    expect(body(cancelled).status).toBe('CANCELLED');
    await http().post(`/api/v1/admin/notifications/${body(later).id}/cancel`).set(editor).expect(409);
    await db.prisma.pushCampaign.update({ where: { id: body(later).id }, data: { scheduledAt: new Date(Date.now() - 1000) } });
    expect(await campaigns.runDue()).toBe(0);
    expect(push.sent).toHaveLength(0);
  });

  it('unit managers reach only people holding appointments at their own unit in the window', async () => {
    const managerA = await staff('UNIT_MANAGER', [unitA]);
    const tomorrow = new Date(Date.now() + 86_400_000);
    const inWindow = await citizen();
    const otherUnit = await citizen();
    const outOfWindow = await citizen();
    await citizen(); // no appointment
    await appointmentFor(inWindow, unitA, tomorrow);
    await appointmentFor(otherUnit, unitB, tomorrow);
    await appointmentFor(outOfWindow, unitA, new Date(Date.now() + 5 * 86_400_000));
    const target = {
      category: 'APPOINTMENT',
      audience: 'UNIT_APPOINTMENTS',
      unitId: unitA,
      windowFrom: new Date(Date.now()).toISOString(),
      windowTo: new Date(Date.now() + 2 * 86_400_000).toISOString(),
    };

    const preview = await http().post('/api/v1/admin/notifications/preview').set(managerA).send(target).expect(200);
    expect(body(preview).usersTargeted).toBe(1);
    await http().post('/api/v1/admin/notifications/preview').set(managerA).send({ ...target, unitId: unitB }).expect(403);
    await http().post('/api/v1/admin/notifications/preview').set(managerA).send({ category: 'ANNOUNCEMENT', audience: 'ALL' }).expect(403);

    const created = await http()
      .post('/api/v1/admin/notifications')
      .set(managerA)
      .send({ ...target, title: 'Birim kapalı', body: 'Yarın elektrik çalışması nedeniyle birim öğleden sonra kapalı.' })
      .expect(201);
    await campaigns.runDue();
    expect(push.sent).toHaveLength(1);
    expect(push.tokens()).toHaveLength(1);

    // Visibility: the B manager neither lists nor opens it (404, not 403).
    const managerB = await staff('UNIT_MANAGER', [unitB]);
    await http().get(`/api/v1/admin/notifications/${body(created).id}`).set(managerB).expect(404);
    const listB = await http().get('/api/v1/admin/notifications').set(managerB).expect(200);
    expect(body(listB).total).toBe(0);
    const listA = await http().get('/api/v1/admin/notifications?status=SENT').set(managerA).expect(200);
    expect(body(listA).items.map((i) => i.id)).toEqual([body(created).id]);
  });

  it('rejects malformed audiences, unknown neighbourhoods, citizens and unrelated staff', async () => {
    const editor = await staff('CONTENT_EDITOR');
    await http().post('/api/v1/admin/notifications/preview').set(editor).send({ category: 'OUTAGE', audience: 'NEIGHBORHOODS' }).expect(422);
    await http()
      .post('/api/v1/admin/notifications/preview')
      .set(editor)
      .send({ category: 'OUTAGE', audience: 'NEIGHBORHOODS', neighborhoodIds: ['00000000-0000-7000-8000-00000000abcd'] })
      .expect(422);
    await http().post('/api/v1/admin/notifications/preview').set(editor).send({ category: 'APPOINTMENT', audience: 'ALL' }).expect(422);
    await http().post('/api/v1/admin/notifications').set(editor).send({ category: 'EVENT', audience: 'ALL', title: 'x'.repeat(80), body: 'gövde' }).expect(400);
    await http().post('/api/v1/admin/notifications').set(editor).send({ category: 'EVENT', audience: 'USERS', userIds: [mahA], title: 'Kişisel', body: 'Merhaba' }).expect(403);

    await http().get('/api/v1/admin/notifications').set(await staff('STAFF', [unitA])).expect(403);
    const cid = await citizen();
    await http()
      .get('/api/v1/admin/notifications')
      .set({ Authorization: `Bearer ${jwt.sign({ sub: cid, role: 'CITIZEN', typ: 'citizen' })}` })
      .expect(401);
  });
});

import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import type { Role } from '../auth/auth.types';
import { istanbulDate } from '../common/istanbul-time';
import { PushSender, RecordingPushSender } from '../notifications/push-sender';
import { createDbTestApp, TestApp } from '../testing/app';
import { createTestDatabase, describeDb, TestDatabase } from '../testing/db';
import { truncate } from '../testing/truncate';
import { EventReminderService } from './event-reminder.service';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const iso = (ms: number) => new Date(Date.now() + ms).toISOString();

describeDb('Events on real PostgreSQL (public list, reminders, panel CRUD + audit)', () => {
  let db: TestDatabase;
  let t: TestApp;
  let jwt: JwtService;
  const push = new RecordingPushSender();
  const http = () => request(t.app.getHttpServer());
  let seq = 0;
  let editor: Record<string, string>;

  async function staff(role: Role) {
    const u = await db.prisma.user.create({ data: { role, fullName: `[ÖRNEK] ${role}` } });
    return { Authorization: `Bearer ${jwt.sign({ sub: u.id, role, typ: 'staff' })}` };
  }

  async function citizen() {
    seq += 1;
    const u = await db.prisma.user.create({
      data: {
        phoneE164: `+90535${String(seq).padStart(7, '0')}`,
        fullName: '[ÖRNEK] Vatandaş',
        devices: { create: { installationId: `ev-inst-${seq}-xxxx`, platform: 'ANDROID', fcmToken: `ev-tok-${seq}` } },
      },
    });
    return { id: u.id, auth: { Authorization: `Bearer ${jwt.sign({ sub: u.id, role: 'CITIZEN', typ: 'citizen' })}` } };
  }

  const base = (over: Record<string, unknown> = {}) => ({
    title: '[ÖRNEK] Açık hava konseri',
    description: '[ÖRNEK] Halk müziği konseri.',
    category: 'CONCERT',
    venueName: '[ÖRNEK] Kent Meydanı',
    startsAt: iso(3 * DAY),
    organizer: '[ÖRNEK] Kültür İşleri',
    source: '[ÖRNEK] resmî duyuru',
    published: true,
    ...over,
  });

  async function create(over: Record<string, unknown> = {}) {
    const res = await http().post('/api/v1/admin/events').set(editor).send(base(over)).expect(201);
    return res.body as { id: string; status: string; publishedAt: string | null };
  }

  beforeAll(async () => {
    db = await createTestDatabase();
    t = await createDbTestApp(db.url, {}, [[PushSender, push]]);
    jwt = t.app.get(JwtService);
    editor = await staff('CONTENT_EDITOR');
  }, 90_000);

  afterAll(async () => {
    await t?.app.close();
    await db?.drop();
  });

  beforeEach(async () => {
    push.sent.splice(0);
    await truncate(db.prisma, ['event_reminders', 'events']);
  });

  it('only content roles manage events; guests read published ones with cache headers', async () => {
    await http().post('/api/v1/admin/events').set(await staff('STAFF')).send(base()).expect(403);
    const c = await citizen();
    await http().get('/api/v1/admin/events').set(c.auth).expect(401);

    const draft = await create({ published: false, title: '[ÖRNEK] Taslak' });
    const pub = await create();
    expect(pub.status).toBe('UPCOMING');

    const list = await http().get('/api/v1/events').expect(200);
    expect(list.headers['cache-control']).toContain('public');
    expect((list.body as { items: { id: string }[] }).items.map((e) => e.id)).toEqual([pub.id]);
    await http().get(`/api/v1/events/${draft.id}`).expect(404);
    const one = await http().get(`/api/v1/events/${pub.id}`).expect(200);
    expect(one.body).not.toHaveProperty('source');

    const ics = await http().get(`/api/v1/events/${pub.id}/calendar.ics`).expect(200);
    expect(ics.headers['content-type']).toContain('text/calendar');
    expect(ics.text).toContain('STATUS:CONFIRMED');

    const audit = await db.prisma.auditLog.findMany({ where: { entity: 'event', entityId: { in: [draft.id, pub.id] } } });
    expect(audit.map((a) => a.action).sort()).toEqual(['EVENT_CREATED', 'EVENT_CREATED']);
  });

  it('filters by category, date range and hides ended events; validates input', async () => {
    const sport = await create({ category: 'SPORTS', startsAt: iso(10 * DAY) });
    await create({ startsAt: iso(2 * DAY) });
    const ended = await db.prisma.event.create({
      data: { ...base({ startsAt: undefined, published: undefined }), category: 'CONCERT', startsAt: new Date(Date.now() - 5 * HOUR), publishedAt: new Date() } as never,
    });

    const all = await http().get('/api/v1/events').expect(200);
    expect((all.body as { total: number }).total).toBe(2);
    expect((all.body as { items: { id: string }[] }).items.some((e) => e.id === ended.id)).toBe(false);
    const sports = await http().get('/api/v1/events?category=SPORTS').expect(200);
    expect((sports.body as { items: { id: string }[] }).items.map((e) => e.id)).toEqual([sport.id]);
    // From tomorrow: the event that ended today is out, the one in 10 days is past `to`.
    const today = istanbulDate(new Date(Date.now() + DAY));
    const inWeek = istanbulDate(new Date(Date.now() + 6 * DAY));
    const week = await http().get(`/api/v1/events?from=${today}&to=${inWeek}`).expect(200);
    expect((week.body as { total: number }).total).toBe(1);
    await http().get(`/api/v1/events?from=${inWeek}&to=${today}`).expect(400);

    // Swapped coordinates, end before start, paid without price, unknown neighborhood.
    const bad = await http().post('/api/v1/admin/events').set(editor).send(base({ lat: 29.2, lng: 40.2 })).expect(400);
    expect((bad.body as { details: { fields: string[] } }).details.fields).toEqual(['lat', 'lng']);
    await http().post('/api/v1/admin/events').set(editor).send(base({ endsAt: iso(2 * DAY) })).expect(400);
    await http().post('/api/v1/admin/events').set(editor).send(base({ isFree: false })).expect(400);
    await http().post('/api/v1/admin/events').set(editor).send(base({ neighborhoodId: '0190c0de-0000-7000-8000-000000000999' })).expect(400);
    await http().post('/api/v1/admin/events').set(editor).send(base({ source: undefined })).expect(400);
  });

  it('reminders: set, change, list, refused too late, sent once by the job', async () => {
    const c = await citizen();
    const other = await citizen();
    const e = await create({ startsAt: iso(2 * DAY) });
    const soon = await create({ startsAt: iso(2 * HOUR) });

    await http().put(`/api/v1/events/${e.id}/reminder`).send({}).expect(401);
    const set = await http().put(`/api/v1/events/${e.id}/reminder`).set(c.auth).send({}).expect(200);
    expect((set.body as { minutesBefore: number }).minutesBefore).toBe(1440);
    await http().put(`/api/v1/events/${e.id}/reminder`).set(c.auth).send({ minutesBefore: 60 }).expect(200);
    await http().put(`/api/v1/events/${e.id}/reminder`).set(c.auth).send({ minutesBefore: 7 }).expect(400);
    const late = await http().put(`/api/v1/events/${soon.id}/reminder`).set(c.auth).send({ minutesBefore: 180 }).expect(409);
    expect((late.body as { code: string }).code).toBe('EVENT_REMINDER_TOO_LATE');
    await http().put(`/api/v1/events/${soon.id}/reminder`).set(other.auth).send({ minutesBefore: 60 }).expect(200);

    const mine = await http().get('/api/v1/me/event-reminders').set(c.auth).expect(200);
    expect((mine.body as { eventId: string; minutesBefore: number }[]).map((r) => [r.eventId, r.minutesBefore])).toEqual([[e.id, 60]]);

    // Make both due; the job sends each exactly once even when run twice.
    await db.prisma.eventReminder.updateMany({ data: { remindAt: new Date(Date.now() - 1000) } });
    const job = t.app.get(EventReminderService);
    expect(await Promise.all([job.run(), job.run()]).then(([a, b]) => a + b)).toBe(2);
    expect(await job.run()).toBe(0);
    expect(push.sent.map((p) => p.message.data)).toEqual(
      expect.arrayContaining([{ type: 'event', id: e.id }, { type: 'event', id: soon.id }]),
    );

    await http().delete(`/api/v1/events/${e.id}/reminder`).set(c.auth).expect(204);
    expect((await http().get('/api/v1/me/event-reminders').set(c.auth).expect(200)).body).toEqual([]);
  });

  it('moving an event re-arms reminders and tells their owners; cancelling notifies and stops them', async () => {
    const c = await citizen();
    const e = await create({ startsAt: iso(3 * DAY) });
    await http().put(`/api/v1/events/${e.id}/reminder`).set(c.auth).send({ minutesBefore: 1440 }).expect(200);

    const newStart = new Date(Date.now() + 5 * DAY);
    await http().patch(`/api/v1/admin/events/${e.id}`).set(editor).send({ startsAt: newStart.toISOString() }).expect(200);
    const r = await db.prisma.eventReminder.findFirstOrThrow({ where: { eventId: e.id } });
    expect(r.remindAt.getTime()).toBe(newStart.getTime() - DAY);
    expect(push.sent.at(-1)?.message.title).toBe('Etkinliğin saati ya da yeri değişti');

    // No change → no audit row.
    const before = await db.prisma.auditLog.count();
    await http().patch(`/api/v1/admin/events/${e.id}`).set(editor).send({ startsAt: newStart.toISOString() }).expect(200);
    expect(await db.prisma.auditLog.count()).toBe(before);

    // Published events cannot be withdrawn or deleted, only cancelled.
    const withdraw = await http().patch(`/api/v1/admin/events/${e.id}`).set(editor).send({ published: false }).expect(409);
    expect((withdraw.body as { code: string }).code).toBe('EVENT_PUBLISHED');
    await http().delete(`/api/v1/admin/events/${e.id}`).set(editor).expect(409);

    const cancelled = await http().post(`/api/v1/admin/events/${e.id}/cancel`).set(editor).send({ reason: 'Hava muhalefeti' }).expect(200);
    expect((cancelled.body as { status: string }).status).toBe('CANCELLED');
    expect(push.sent.at(-1)?.message.title).toBe('Etkinlik iptal edildi');
    expect(push.sent.at(-1)?.tokens.length).toBe(1);
    await http().post(`/api/v1/admin/events/${e.id}/cancel`).set(editor).send({ reason: 'tekrar' }).expect(409);
    await http().patch(`/api/v1/admin/events/${e.id}`).set(editor).send({ title: 'Yeni ad' }).expect(409);

    // Citizens still see the cancellation (nothing silently disappears) and cannot set reminders.
    const pub = await http().get(`/api/v1/events/${e.id}`).expect(200);
    expect(pub.body).toMatchObject({ status: 'CANCELLED', cancelReason: 'Hava muhalefeti' });
    await http().put(`/api/v1/events/${e.id}/reminder`).set(c.auth).send({}).expect(409);
    await db.prisma.eventReminder.updateMany({ data: { remindAt: new Date(Date.now() - 1000), sentAt: null } });
    expect(await t.app.get(EventReminderService).run()).toBe(0);

    await http().delete(`/api/v1/admin/events/${e.id}`).set(editor).expect(204);
    await http().get(`/api/v1/events/${e.id}`).expect(404);
    const actions = (await db.prisma.auditLog.findMany({ where: { entityId: e.id }, orderBy: { createdAt: 'asc' } })).map((a) => a.action);
    expect(actions).toEqual(['EVENT_CREATED', 'EVENT_UPDATED', 'EVENT_CANCELLED', 'EVENT_DELETED']);
  });

  it('panel lists drafts and states, publishes a draft, deletes a draft', async () => {
    const draft = await create({ published: false, title: '[ÖRNEK] Satranç turnuvası', category: 'SPORTS' });
    await create({ title: '[ÖRNEK] Tiyatro' });
    const drafts = await http().get('/api/v1/admin/events?state=DRAFT').set(editor).expect(200);
    expect((drafts.body as { items: { id: string }[] }).items.map((e) => e.id)).toEqual([draft.id]);
    const found = await http().get('/api/v1/admin/events?q=satranç').set(editor).expect(200);
    expect((found.body as { total: number }).total).toBe(1);

    const published = await http().patch(`/api/v1/admin/events/${draft.id}`).set(editor).send({ published: true }).expect(200);
    expect((published.body as { publishedAt: string | null }).publishedAt).not.toBeNull();
    expect((await db.prisma.auditLog.findFirstOrThrow({ where: { entityId: draft.id, action: 'EVENT_PUBLISHED' } })).actorId).toBeTruthy();

    const other = await create({ published: false });
    await http().delete(`/api/v1/admin/events/${other.id}`).set(editor).expect(204);
    await http().get(`/api/v1/admin/events/${other.id}`).set(editor).expect(404);
  });
});

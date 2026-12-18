import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { PushSender, RecordingPushSender } from '../notifications/push-sender';
import { createDbTestApp, TestApp } from '../testing/app';
import { createTestDatabase, describeDb, TestDatabase } from '../testing/db';
import { LibraryEventsService } from './library-events.service';

const MIN = 60_000;
const HOUR = 60 * MIN;

interface RegView {
  id: string;
  status: string;
  code: string | null;
  qrPayload: string | null;
  waitlistPosition: number | null;
}
interface EventView {
  id: string;
  seatsLeft: number;
  waitlistLength: number;
  registrationOpen: boolean;
  capacity: number;
  notified?: number;
}
const reg = (r: { body: unknown }) => r.body as RegView;
const ev = (r: { body: unknown }) => r.body as EventView;

describeDb('Library events with quota and waiting list on real PostgreSQL (K-037)', () => {
  let db: TestDatabase;
  let t: TestApp;
  let jwt: JwtService;
  let events: LibraryEventsService;
  let unitId: string;
  let otherUnitId: string;
  let librarian: Record<string, string>;
  let seq = 0;
  const push = new RecordingPushSender();
  const http = () => request(t.app.getHttpServer());

  async function citizen() {
    seq += 1;
    const u = await db.prisma.user.create({
      data: {
        phoneE164: `+90538${String(seq).padStart(7, '0')}`,
        fullName: `[ÖRNEK] Vatandaş ${seq}`,
        devices: { create: { installationId: `ev-${seq}-xxxx`, platform: 'ANDROID', fcmToken: `ev-tok-${seq}` } },
      },
    });
    return { id: u.id, auth: { Authorization: `Bearer ${jwt.sign({ sub: u.id, role: 'CITIZEN', typ: 'citizen' })}` } };
  }

  async function staffOf(unit: string) {
    const u = await db.prisma.user.create({ data: { role: 'LIBRARY_STAFF', staffUnits: { create: { unitId: unit } } } });
    return { Authorization: `Bearer ${jwt.sign({ sub: u.id, role: 'LIBRARY_STAFF', typ: 'staff' })}` };
  }

  async function newEvent(over: Record<string, unknown> = {}) {
    const startsAt = new Date(Date.now() + 2 * 24 * HOUR);
    const res = await http()
      .post(`/api/v1/admin/library/units/${unitId}/events`)
      .set(librarian)
      .send({
        title: '[ÖRNEK] Çocuk atölyesi',
        place: 'Çocuk bölümü',
        audienceNote: '7–12 yaş',
        startsAt: startsAt.toISOString(),
        endsAt: new Date(startsAt.getTime() + 2 * HOUR).toISOString(),
        capacity: 2,
        waitlistCapacity: 2,
        ...over,
      })
      .expect(201);
    return ev(res).id;
  }

  const register = (c: { auth: Record<string, string> }, eventId: string, seats?: number, key = randomUUID()) =>
    http().post(`/api/v1/library/events/${eventId}/registrations`).set(c.auth).set('Idempotency-Key', key).send(seats ? { seats } : {});

  beforeAll(async () => {
    db = await createTestDatabase();
    t = await createDbTestApp(db.url, {}, [[PushSender, push]]);
    jwt = t.app.get(JwtService);
    events = t.app.get(LibraryEventsService);
    unitId = (await db.prisma.unit.create({ data: { name: '[ÖRNEK] Kütüphane' } })).id;
    otherUnitId = (await db.prisma.unit.create({ data: { name: '[ÖRNEK] Başka Kütüphane' } })).id;
    librarian = await staffOf(unitId);
  }, 90_000);

  afterAll(async () => {
    await t?.app.close();
    await db?.drop();
  });

  beforeEach(() => push.sent.splice(0));

  it('fills seats, then the waiting list, then refuses; replays are idempotent; one active registration per person', async () => {
    const id = await newEvent();
    const [a, b, c, d, e] = await Promise.all([citizen(), citizen(), citizen(), citizen(), citizen()]);
    const key = randomUUID();
    const ra = reg(await register(a, id, undefined, key).expect(201));
    expect(ra.status).toBe('REGISTERED');
    expect(ra.qrPayload).toMatch(/^KESTELIM:LEV:1:/);
    expect(reg(await register(a, id, undefined, key).expect(201)).id).toBe(ra.id);
    await register(a, id).expect(409);

    expect(reg(await register(b, id).expect(201)).status).toBe('REGISTERED');
    const rc = reg(await register(c, id).expect(201));
    expect(rc).toMatchObject({ status: 'WAITLISTED', waitlistPosition: 1, code: null, qrPayload: null });
    expect(reg(await register(d, id).expect(201)).waitlistPosition).toBe(2);
    const full = await register(e, id).expect(409);
    expect((full.body as { code: string }).code).toBe('LIBRARY_EVENT_FULL');

    const pub = ev(await http().get(`/api/v1/library/events/${id}`).expect(200));
    expect(pub).toMatchObject({ seatsLeft: 0, waitlistLength: 2, registrationOpen: true });
  });

  it('never exceeds capacity under 60 concurrent registrations', async () => {
    const id = await newEvent({ capacity: 10, waitlistCapacity: 5 });
    const people = await Promise.all(Array.from({ length: 60 }, () => citizen()));
    const results = await Promise.all(people.map((p) => register(p, id)));
    const statuses = results.map((r) => (r.status === 201 ? reg(r).status : String(r.status)));
    expect(statuses.filter((s) => s === 'REGISTERED')).toHaveLength(10);
    expect(statuses.filter((s) => s === 'WAITLISTED')).toHaveLength(5);
    expect(statuses.filter((s) => s === '409')).toHaveLength(45);
  }, 60_000);

  it('a cancellation promotes the first waiting person who fits and pushes them', async () => {
    const id = await newEvent({ capacity: 3, maxSeatsPerRegistration: 2, waitlistCapacity: 5 });
    const [a, b, family, single] = await Promise.all([citizen(), citizen(), citizen(), citizen()]);
    const ra = reg(await register(a, id).expect(201));
    await register(b, id, 2).expect(201);
    await register(family, id, 3).expect(422); // over the per-registration limit
    expect(reg(await register(family, id, 2).expect(201)).status).toBe('WAITLISTED');
    expect(reg(await register(single, id).expect(201)).status).toBe('WAITLISTED');

    // One seat frees up: the family (2) does not fit, the single person behind them does.
    await http().post(`/api/v1/library/event-registrations/${ra.id}/cancel`).set(a.auth).expect(200);
    const mine = (await http().get('/api/v1/library/event-registrations/mine').set(single.auth).expect(200)).body as RegView[];
    expect(mine[0].status).toBe('REGISTERED');
    expect(mine[0].qrPayload).not.toBeNull();
    expect(push.sent).toHaveLength(1);
    expect(push.sent[0].message.title).toBe('Etkinlikte yer açıldı');
    expect(push.sent[0].message.data).toEqual({ type: 'library-event', id });

    // Raising the capacity lets the family in.
    const updated = ev(await http().patch(`/api/v1/admin/library/events/${id}`).set(librarian).send({ capacity: 5 }).expect(200));
    expect(updated).toMatchObject({ seatsLeft: 0, waitlistLength: 0 });
    await http().patch(`/api/v1/admin/library/events/${id}`).set(librarian).send({ capacity: 2 }).expect(409);
  });

  it('others cannot see or cancel my registration; staff of another library cannot manage the event', async () => {
    const id = await newEvent();
    const [a, b] = await Promise.all([citizen(), citizen()]);
    const ra = reg(await register(a, id).expect(201));
    await http().get(`/api/v1/library/event-registrations/${ra.id}`).set(b.auth).expect(404);
    await http().post(`/api/v1/library/event-registrations/${ra.id}/cancel`).set(b.auth).expect(404);

    const other = await staffOf(otherUnitId);
    await http().get(`/api/v1/admin/library/events/${id}/registrations`).set(other).expect(404);
    await http().patch(`/api/v1/admin/library/events/${id}`).set(other).send({ capacity: 9 }).expect(404);
    await http().post(`/api/v1/admin/library/events/${id}/cancel`).set(other).send({ reason: 'deneme' }).expect(404);
    await http().post(`/api/v1/admin/library/units/${unitId}/events`).set(other).send({}).expect(403);
    await http()
      .post('/api/v1/admin/library/events/check-in')
      .set(other)
      .send({ qrPayload: ra.qrPayload })
      .expect(404);

    const list = (await http().get(`/api/v1/admin/library/events/${id}/registrations`).set(librarian).expect(200)).body as { citizen: Record<string, unknown> }[];
    expect(Object.keys(list[0].citizen)).toEqual(['fullName']); // no phone numbers
  });

  it('staff read one event: counts per status, any age, scoped to their library (K-117)', async () => {
    const id = await newEvent({ capacity: 2, waitlistCapacity: 2 });
    const [a, b, c] = [await citizen(), await citizen(), await citizen()];
    await register(a, id).expect(201);
    await register(b, id).expect(201);
    await register(c, id).expect(201); // waiting list

    const one = (await http().get(`/api/v1/admin/library/events/${id}`).set(librarian).expect(200)).body as Record<string, unknown> & {
      registrationsByStatus: Record<string, { registrations: number; seats: number }>;
    };
    expect(one).toMatchObject({ id, unitId, status: 'ACTIVE', cancelReason: null, seatsLeft: 0, waitlistLength: 1 });
    expect(one.registrationsByStatus).toEqual({ REGISTERED: { registrations: 2, seats: 2 }, WAITLISTED: { registrations: 1, seats: 1 } });
    expect(JSON.stringify(one)).not.toMatch(/fullName|phone/); // people are on the registrations route only

    // Another library's staff and citizens: no.
    await http().get(`/api/v1/admin/library/events/${id}`).set(await staffOf(otherUnitId)).expect(404);
    await http().get(`/api/v1/admin/library/events/${id}`).set(a.auth).expect(401);
    await http().get('/api/v1/admin/library/events/0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b').set(librarian).expect(404);

    // Older than the list's 30-day window: still readable by id.
    await db.prisma.libraryEvent.update({
      where: { id },
      data: { startsAt: new Date(Date.now() - 60 * 24 * HOUR), endsAt: new Date(Date.now() - 60 * 24 * HOUR + 2 * HOUR) },
    });
    const list = (await http().get(`/api/v1/admin/library/units/${unitId}/events`).set(librarian).expect(200)).body as { id: string }[];
    expect(list.map((e) => e.id)).not.toContain(id);
    await http().get(`/api/v1/admin/library/events/${id}`).set(librarian).expect(200);
  });

  it('door check-in works from 30 minutes before the start; wrong code and desk QRs are refused', async () => {
    const id = await newEvent();
    const a = await citizen();
    const ra = reg(await register(a, id).expect(201));
    await http().post('/api/v1/admin/library/events/check-in').set(librarian).send({ qrPayload: ra.qrPayload }).expect(409);

    await db.prisma.libraryEvent.update({ where: { id }, data: { startsAt: new Date(Date.now() + 20 * MIN), endsAt: new Date(Date.now() + 2 * HOUR) } });
    await http()
      .post('/api/v1/admin/library/events/check-in')
      .set(librarian)
      .send({ qrPayload: ra.qrPayload!.replace(/:[A-Z0-9]{6}$/, ':ZZZZZZ') })
      .expect(400);
    await http()
      .post('/api/v1/admin/library/events/check-in')
      .set(librarian)
      .send({ qrPayload: `KESTELIM:LIB:1:${ra.id}:${ra.code}` })
      .expect(400);
    const done = reg(await http().post('/api/v1/admin/library/events/check-in').set(librarian).send({ qrPayload: ra.qrPayload }).expect(200));
    expect(done.status).toBe('ATTENDED');
    await http().post('/api/v1/admin/library/events/check-in').set(librarian).send({ qrPayload: ra.qrPayload }).expect(409);
  });

  it('cancelling the event notifies everyone registered or waiting and closes registration', async () => {
    const id = await newEvent({ capacity: 1 });
    const [a, b] = await Promise.all([citizen(), citizen()]);
    await register(a, id).expect(201);
    await register(b, id).expect(201);
    const cancelled = ev(await http().post(`/api/v1/admin/library/events/${id}/cancel`).set(librarian).send({ reason: 'Yazar hastalandı' }).expect(200));
    expect(cancelled.notified).toBe(2);
    expect(push.sent.flatMap((s) => s.tokens)).toHaveLength(2);
    expect(push.sent[0].message.body).toContain('Yazar hastalandı');
    await http().get(`/api/v1/library/events/${id}`).expect(404);
    await register(await citizen(), id).expect(409);
    const regs = await db.prisma.libraryEventRegistration.findMany({ where: { eventId: id } });
    expect(regs.every((r) => r.status === 'EVENT_CANCELLED')).toBe(true);
  });

  it('housekeeping: promotes after an account deletion, expires the waiting list at the start, marks no-shows at the end', async () => {
    const id = await newEvent({ capacity: 1 });
    const [a, b, c] = await Promise.all([citizen(), citizen(), citizen()]);
    await register(a, id).expect(201);
    await register(b, id).expect(201);
    await register(c, id).expect(201);

    await http().delete('/api/v1/me').set(a.auth).expect((r) => expect([200, 204]).toContain(r.status));
    const first = await events.housekeeping();
    expect(first.promoted).toBe(1);
    const statusOf = async (userId: string) => (await db.prisma.libraryEventRegistration.findFirstOrThrow({ where: { eventId: id, userId } })).status;
    expect(await statusOf(b.id)).toBe('REGISTERED');
    expect(await statusOf(c.id)).toBe('WAITLISTED');

    await db.prisma.libraryEvent.update({ where: { id }, data: { startsAt: new Date(Date.now() - HOUR), endsAt: new Date(Date.now() - MIN) } });
    const second = await events.housekeeping();
    expect(second).toMatchObject({ expired: 1, noShow: 1 });
    expect(await statusOf(b.id)).toBe('NO_SHOW');
    expect(await statusOf(c.id)).toBe('EXPIRED');
  });

  it('registration does not open before registrationOpensAt; bad event times are refused', async () => {
    const startsAt = new Date(Date.now() + 5 * 24 * HOUR);
    const id = await newEvent({
      startsAt: startsAt.toISOString(),
      endsAt: new Date(startsAt.getTime() + HOUR).toISOString(),
      registrationOpensAt: new Date(Date.now() + 24 * HOUR).toISOString(),
    });
    expect(ev(await http().get(`/api/v1/library/events/${id}`).expect(200)).registrationOpen).toBe(false);
    await register(await citizen(), id).expect(409);

    await http()
      .post(`/api/v1/admin/library/units/${unitId}/events`)
      .set(librarian)
      .send({ title: 'Geçmiş', startsAt: new Date(Date.now() - HOUR).toISOString(), endsAt: new Date().toISOString(), capacity: 5 })
      .expect(422);
    const upcoming = (await http().get(`/api/v1/library/units/${unitId}/events`).expect(200)).body as EventView[];
    expect(upcoming.some((e) => e.id === id)).toBe(true);
  });
});

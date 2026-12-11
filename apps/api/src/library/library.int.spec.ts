import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { addDays, localDateOf } from '../appointments/local-time';
import type { Principal } from '../authz/principal';
import { ApiError } from '../common/api-error';
import { createDbTestApp, TestApp } from '../testing/app';
import { createTestDatabase, describeDb, TestDatabase } from '../testing/db';
import { LibraryService } from './library.service';

const MIN = 60_000;

describeDb('Library reservations on real PostgreSQL', () => {
  let db: TestDatabase;
  let t: TestApp;
  let jwt: JwtService;
  let lib: LibraryService;
  let unitId: string;
  let otherUnitId: string;
  let desks: string[];
  let seq = 0;
  const http = () => request(t.app.getHttpServer());
  const tomorrow = () => addDays(localDateOf(new Date()), 1);

  async function citizen(): Promise<Principal & { auth: Record<string, string> }> {
    seq += 1;
    const u = await db.prisma.user.create({ data: { phoneE164: `+90537${String(seq).padStart(7, '0')}` } });
    return {
      userId: u.id,
      role: 'CITIZEN',
      audience: 'citizen',
      deviceId: null,
      unitIds: [],
      auth: { Authorization: `Bearer ${jwt.sign({ sub: u.id, role: 'CITIZEN', typ: 'citizen' })}` },
    };
  }

  async function librarian(unit: string) {
    const u = await db.prisma.user.create({ data: { role: 'LIBRARY_STAFF', staffUnits: { create: { unitId: unit } } } });
    return { Authorization: `Bearer ${jwt.sign({ sub: u.id, role: 'LIBRARY_STAFF', typ: 'staff' })}` };
  }

  async function code(promise: Promise<unknown>): Promise<string> {
    return promise.then(
      () => 'OK',
      (e: unknown) => (e instanceof ApiError ? e.code : `THROWN ${String(e)}`),
    );
  }

  /** Inserts a reservation directly (bypassing booking rules) around "now" for time-window tests. */
  async function rawReservation(userId: string, resourceId: string, startsInMin: number, minutes = 60, status: 'BOOKED' | 'CHECKED_IN' = 'BOOKED') {
    const startsAt = new Date(Date.now() + startsInMin * MIN);
    return db.prisma.libraryReservation.create({
      data: { resourceId, unitId, userId, startsAt, endsAt: new Date(startsAt.getTime() + minutes * MIN), code: 'ACD347', status },
    });
  }

  beforeAll(async () => {
    db = await createTestDatabase();
    t = await createDbTestApp(db.url);
    jwt = t.app.get(JwtService);
    lib = t.app.get(LibraryService);
    unitId = (await db.prisma.unit.create({ data: { name: '[ÖRNEK] Kütüphane' } })).id;
    otherUnitId = (await db.prisma.unit.create({ data: { name: '[ÖRNEK] Başka Kütüphane' } })).id;
    await db.prisma.libraryResource.create({ data: { unitId: otherUnitId, type: 'DESK', name: 'Masa X' } });

    const admin = await librarian(unitId);
    await http()
      .post(`/api/v1/admin/library/units/${unitId}/resources`)
      .set(admin)
      .send({
        resources: Array.from({ length: 10 }, (_, i) => ({
          type: 'DESK',
          name: `Masa ${i + 1}`,
          zone: 'Üst salon',
          features: i < 3 ? ['POWER'] : [],
          layoutX: i * 50,
          layoutY: 100,
        })),
      })
      .expect(201);
    desks = (await db.prisma.libraryResource.findMany({ where: { unitId }, orderBy: { name: 'asc' } })).map((d) => d.id);
  }, 90_000);

  afterAll(async () => {
    await t?.app.close();
    await db?.drop();
  });

  it('200 citizens race for the same desk and window: exactly one wins', async () => {
    const people = await Promise.all(Array.from({ length: 200 }, () => citizen()));
    const results = await Promise.all(
      people.map((p) =>
        code(lib.reserve(p, { resourceId: desks[9], date: tomorrow(), startMinute: 600, endMinute: 720, idempotencyKey: randomUUID() })),
      ),
    );
    expect(results.filter((r) => r === 'OK')).toHaveLength(1);
    expect(results.filter((r) => r === 'LIBRARY_RESOURCE_TAKEN')).toHaveLength(199);
  }, 60_000);

  it('"best free desk" for 30 people and 9 free desks: 9 distinct desks, the rest told none is left', async () => {
    const people = await Promise.all(Array.from({ length: 30 }, () => citizen()));
    const results = await Promise.all(
      people.map((p) => lib.reserve(p, { unitId, date: tomorrow(), startMinute: 600, endMinute: 720, idempotencyKey: randomUUID() }).then(
        (r) => r.resource.id,
        (e: ApiError) => e.code,
      )),
    );
    const won = results.filter((r) => desks.includes(r));
    expect(won).toHaveLength(9);
    expect(new Set(won).size).toBe(9);
    expect(results.filter((r) => r === 'LIBRARY_NO_FREE_RESOURCE')).toHaveLength(21);
  }, 60_000);

  it('the database itself refuses overlapping active reservations (exclusion constraint)', async () => {
    const p = await citizen();
    await rawReservation(p.userId, desks[0], 5000, 60);
    await expect(rawReservation(p.userId, desks[0], 5030, 60)).rejects.toThrow();
    // Not overlapping, or cancelled, is fine.
    await rawReservation(p.userId, desks[0], 5060, 60);
  });

  it('rules: alignment, hours, horizon, overlap, daily limit, feature filter, idempotency', async () => {
    const p = await citizen();
    const day = tomorrow();
    expect(await code(lib.reserve(p, { unitId, date: day, startMinute: 610, endMinute: 700, idempotencyKey: randomUUID() }))).toBe('LIBRARY_WINDOW_INVALID');
    expect(await code(lib.reserve(p, { unitId, date: day, startMinute: 420, endMinute: 540, idempotencyKey: randomUUID() }))).toBe('LIBRARY_WINDOW_INVALID');
    expect(await code(lib.reserve(p, { unitId, date: addDays(day, 1), startMinute: 840, endMinute: 900, idempotencyKey: randomUUID() }))).toBe('LIBRARY_DAY_NOT_OPEN');
    expect(await code(lib.reserve(p, { unitId, date: day, startMinute: 840, endMinute: 900, idempotencyKey: undefined }))).toBe('IDEMPOTENCY_KEY_REQUIRED');

    const key = randomUUID();
    const first = await lib.reserve(p, { unitId, date: day, startMinute: 780, endMinute: 960, features: ['POWER'], idempotencyKey: key });
    const replay = await lib.reserve(p, { unitId, date: day, startMinute: 780, endMinute: 960, features: ['POWER'], idempotencyKey: key });
    expect(replay.id).toBe(first.id);
    expect(desks.slice(0, 3)).toContain(first.resource.id);

    expect(await code(lib.reserve(p, { unitId, date: day, startMinute: 900, endMinute: 1020, idempotencyKey: randomUUID() }))).toBe('LIBRARY_OVERLAP');
    await lib.reserve(p, { unitId, date: day, startMinute: 960, endMinute: 1140, idempotencyKey: randomUUID() });
    expect(await code(lib.reserve(p, { unitId, date: day, startMinute: 1140, endMinute: 1170, idempotencyKey: randomUUID() }))).toBe('LIBRARY_DAILY_LIMIT');
  });

  it('check-in only from 5 min before to 15 min after the start; staff of another library cannot', async () => {
    const p = await citizen();
    const now = await rawReservation(p.userId, desks[4], 3);
    const later = await rawReservation(p.userId, desks[5], 30);
    const desk = await librarian(unitId);
    const otherDesk = await librarian(otherUnitId);
    const qr = (id: string) => `KESTELIM:LIB:1:${id}:ACD347`;

    await http().post('/api/v1/admin/library/check-in').set(otherDesk).send({ qrPayload: qr(now.id) }).expect(404);
    const ok = await http().post('/api/v1/admin/library/check-in').set(desk).send({ qrPayload: qr(now.id) }).expect(200);
    expect(ok.body).toMatchObject({ status: 'CHECKED_IN' });
    const early = await http().post('/api/v1/admin/library/check-in').set(desk).send({ qrPayload: qr(later.id) }).expect(409);
    expect(early.body).toMatchObject({ code: 'LIBRARY_CHECKIN_WINDOW' });

    const occupancy = await http().get(`/api/v1/library/units/${unitId}/occupancy`).expect(200);
    expect(occupancy.body).toMatchObject({ totalDesks: 10 });
    expect((occupancy.body as { occupiedDesks: number }).occupiedDesks).toBeGreaterThanOrEqual(0);
  });

  it('unclaimed reservations are released after 15 min (desk freed); repeated no-shows block booking', async () => {
    const p = await citizen();
    const stale = await rawReservation(p.userId, desks[6], -20);
    const fresh = await rawReservation(p.userId, desks[7], -10);
    const result = await lib.housekeeping();
    expect(result.released).toBeGreaterThanOrEqual(1);
    expect((await db.prisma.libraryReservation.findUniqueOrThrow({ where: { id: stale.id } })).status).toBe('RELEASED_NO_SHOW');
    expect((await db.prisma.libraryReservation.findUniqueOrThrow({ where: { id: fresh.id } })).status).toBe('BOOKED');

    // The released desk can be taken by someone else for the same time.
    const q = await citizen();
    await rawReservation(q.userId, desks[6], -20 + 1, 30);

    await rawReservation(p.userId, desks[8], -200);
    await rawReservation(p.userId, desks[8], -400);
    await lib.housekeeping();
    expect(await code(lib.reserve(p, { unitId, date: tomorrow(), startMinute: 540, endMinute: 570, idempotencyKey: randomUUID() }))).toBe('LIBRARY_BLOCKED');
  });

  it('IDOR: another citizen cannot see or release my reservation; HTTP flow works end to end', async () => {
    const a = await citizen();
    const b = await citizen();
    const res = await http()
      .post('/api/v1/library/reservations')
      .set(a.auth)
      .set('Idempotency-Key', randomUUID())
      .send({ unitId, date: tomorrow(), startMinute: 1380, endMinute: 1440 })
      .expect(201);
    const id = (res.body as { id: string; qrPayload: string }).id;
    expect((res.body as { qrPayload: string }).qrPayload).toMatch(/^KESTELIM:LIB:1:/);

    await http().get(`/api/v1/library/reservations/${id}`).set(b.auth).expect(404);
    await http().post(`/api/v1/library/reservations/${id}/release`).set(b.auth).expect(404);
    const released = await http().post(`/api/v1/library/reservations/${id}/release`).set(a.auth).expect(200);
    expect(released.body).toMatchObject({ status: 'CANCELLED' });

    const map = await http()
      .get(`/api/v1/library/units/${unitId}/availability?date=${tomorrow()}&startMinute=600&endMinute=720`)
      .expect(200);
    expect((map.body as { resources: { free: boolean }[] }).resources.every((r) => r.free === false)).toBe(true);
  });

  it('rules are editable per library by its staff only', async () => {
    const desk = await librarian(unitId);
    const other = await librarian(otherUnitId);
    const body = {
      openMinute: 540,
      closeMinute: 1320,
      slotGranularityMin: 30,
      maxBlockMinutes: 120,
      maxMinutesPerDay: 240,
      bookAheadDays: 1,
      checkinEarlyMinutes: 5,
      checkinGraceMinutes: 15,
      noShowLimit: 3,
      noShowWindowDays: 30,
      noShowBlockDays: 7,
      examPeriods: [{ from: '2027-01-04', to: '2027-01-22', maxMinutesPerDay: 180 }],
    };
    await http().put(`/api/v1/admin/library/units/${unitId}/rules`).set(other).send(body).expect(403);
    const saved = await http().put(`/api/v1/admin/library/units/${unitId}/rules`).set(desk).send(body).expect(200);
    expect(saved.body).toMatchObject({ closeMinute: 1320, maxBlockMinutes: 120, examPeriods: [{ from: '2027-01-04' }] });
    const p = await citizen();
    expect(await code(lib.reserve(p, { unitId, date: tomorrow(), startMinute: 1260, endMinute: 1380, idempotencyKey: randomUUID() }))).toBe('LIBRARY_WINDOW_INVALID');
  });
  it('publishes the booking rules without login, with today’s exam-period limits (K-108)', async () => {
    const res = await http().get(`/api/v1/library/units/${unitId}/rules`).expect(200);
    expect(res.headers['cache-control']).toBe('public, max-age=300');
    const body = res.body as { checkinEarlyMinutes: number; checkinGraceMinutes: number; today: { date: string; maxMinutesPerDay: number; examPeriod: unknown } };
    expect(body).toMatchObject({ checkinEarlyMinutes: 5, checkinGraceMinutes: 15 });
    expect(body.today.date).toBe(localDateOf(new Date()));

    const today = localDateOf(new Date());
    await http()
      .put(`/api/v1/admin/library/units/${unitId}/rules`)
      .set(await librarian(unitId))
      .send({
        openMinute: 540,
        closeMinute: 1440,
        slotGranularityMin: 30,
        maxBlockMinutes: 180,
        maxMinutesPerDay: 360,
        bookAheadDays: 1,
        checkinEarlyMinutes: 5,
        checkinGraceMinutes: 15,
        noShowLimit: 3,
        noShowWindowDays: 30,
        noShowBlockDays: 7,
        examPeriods: [{ from: today, to: addDays(today, 3), maxMinutesPerDay: 120, maxBlockMinutes: 60 }],
      })
      .expect(200);
    const exam = await http().get(`/api/v1/library/units/${unitId}/rules`).expect(200);
    expect((exam.body as { maxMinutesPerDay: number }).maxMinutesPerDay).toBe(360);
    expect((exam.body as typeof body).today).toMatchObject({ maxMinutesPerDay: 120, maxBlockMinutes: 60, examPeriod: { from: today } });

    const empty = await db.prisma.unit.create({ data: { name: '[ÖRNEK] Kütüphane olmayan birim' } });
    await http().get(`/api/v1/library/units/${empty.id}/rules`).expect(404);
  });
});

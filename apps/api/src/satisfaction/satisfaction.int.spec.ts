import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import type { Role } from '../auth/auth.types';
import { createDbTestApp, TestApp } from '../testing/app';
import { createTestDatabase, describeDb, TestDatabase } from '../testing/db';

const DAY = 86_400_000;

/** Visit ratings and the satisfaction trend (K-115). */
describeDb('Satisfaction on real PostgreSQL', () => {
  let db: TestDatabase;
  let t: TestApp;
  let unitA: string;
  let unitB: string;
  let serviceA: string;
  let seq = 0;
  const http = () => request(t.app.getHttpServer());
  const sign = (sub: string, role: Role, typ: 'citizen' | 'staff') => ({ Authorization: `Bearer ${t.app.get(JwtService).sign({ sub, role, typ })}` });

  async function citizen() {
    seq += 1;
    const u = await db.prisma.user.create({ data: { phoneE164: `+90535${String(seq).padStart(7, '0')}` } });
    return { id: u.id, h: sign(u.id, 'CITIZEN', 'citizen') };
  }
  async function staff(role: Role, units: string[] = []) {
    const u = await db.prisma.user.create({ data: { role, staffUnits: { create: units.map((unitId) => ({ unitId })) } } });
    return sign(u.id, role, 'staff');
  }
  async function visit(userId: string, status: 'COMPLETED' | 'BOOKED' | 'NO_SHOW', endedDaysAgo: number) {
    seq += 1;
    const startsAt = new Date(Date.now() - endedDaysAgo * DAY - 20 * 60_000 + seq * 1000);
    const slot = await db.prisma.appointmentSlot.create({ data: { serviceId: serviceA, startsAt, endsAt: new Date(startsAt.getTime() + 20 * 60_000), capacity: 1 } });
    return db.prisma.appointment.create({ data: { userId, slotId: slot.id, serviceId: serviceA, unitId: unitA, status, code: `C${seq}` } });
  }

  beforeAll(async () => {
    db = await createTestDatabase();
    t = await createDbTestApp(db.url);
    unitA = (await db.prisma.unit.create({ data: { name: '[ÖRNEK] Birim A' } })).id;
    unitB = (await db.prisma.unit.create({ data: { name: '[ÖRNEK] Birim B' } })).id;
    serviceA = (await db.prisma.service.create({ data: { unitId: unitA, name: '[ÖRNEK] Hizmet', durationMinutes: 20 } })).id;
  }, 90_000);

  afterAll(async () => {
    await t?.app.close();
    await db?.drop();
  });

  it('a completed visit is rated once, 1–5, within 14 days, by its owner only', async () => {
    const c = await citizen();
    const other = await citizen();
    const done = await visit(c.id, 'COMPLETED', 1);
    await http().post(`/api/v1/appointments/${done.id}/rate`).send({ score: 5 }).expect(401);
    await http().post(`/api/v1/appointments/${done.id}/rate`).set(other.h).send({ score: 5 }).expect(404); // IDOR
    await http().post(`/api/v1/appointments/${done.id}/rate`).set(c.h).send({ score: 6 }).expect(400);
    await http().post(`/api/v1/appointments/${done.id}/rate`).set(c.h).send({ score: 4, note: 'x' }).expect(400); // no free text

    const twice = await Promise.all([1, 2, 3].map(() => http().post(`/api/v1/appointments/${done.id}/rate`).set(c.h).send({ score: 4 })));
    expect(twice.map((r) => r.status).sort()).toEqual([200, 409, 409]);
    expect((await db.prisma.appointment.findUniqueOrThrow({ where: { id: done.id } })).satisfactionScore).toBe(4);

    for (const [status, days] of [['BOOKED', -1], ['NO_SHOW', 1], ['COMPLETED', 15]] as const) {
      const a = await visit(c.id, status, days);
      expect((await http().post(`/api/v1/appointments/${a.id}/rate`).set(c.h).send({ score: 3 }).expect(409)).body).toMatchObject({ code: 'RATING_NOT_ALLOWED' });
    }
    const exported = (await http().get('/api/v1/me/export').set(c.h).expect(200)).body as { appointments: { id: string; satisfactionScore: number | null }[] };
    expect(exported.appointments.find((x) => x.id === done.id)?.satisfactionScore).toBe(4);
  });

  it('a used library block can be rated after it ended; not before, not someone else’s', async () => {
    const c = await citizen();
    const desk = await db.prisma.libraryResource.create({ data: { unitId: unitB, type: 'DESK', name: `Masa ${seq}` } });
    const mk = (status: 'COMPLETED' | 'BOOKED' | 'RELEASED_NO_SHOW', endsInMin: number) =>
      db.prisma.libraryReservation.create({
        data: { resourceId: desk.id, unitId: unitB, userId: c.id, status, code: 'LIB001', startsAt: new Date(Date.now() + (endsInMin - 120) * 60_000), endsAt: new Date(Date.now() + endsInMin * 60_000) },
      });
    const used = await mk('COMPLETED', -10);
    await http().post(`/api/v1/library/reservations/${used.id}/rate`).set((await citizen()).h).send({ score: 5 }).expect(404);
    await http().post(`/api/v1/library/reservations/${used.id}/rate`).set(c.h).send({ score: 5 }).expect(200);
    await http().post(`/api/v1/library/reservations/${used.id}/rate`).set(c.h).send({ score: 5 }).expect(409);
    await http().post(`/api/v1/library/reservations/${(await mk('BOOKED', 600)).id}/rate`).set(c.h).send({ score: 5 }).expect(409);
    await http().post(`/api/v1/library/reservations/${(await mk('RELEASED_NO_SHOW', -600)).id}/rate`).set(c.h).send({ score: 5 }).expect(409);
  });

  it('trend: periods oldest first, unit and category breakdown, unit-scoped for managers', async () => {
    const category = await db.prisma.complaintCategory.create({ data: { slug: 'ornek-trend', name: '[ÖRNEK] Yol' } });
    const complaint = (unitId: string, score: number, closedDaysAgo: number) => {
      seq += 1;
      return db.prisma.complaint.create({
        data: {
          trackingNo: `KST-2026-${String(800000 + seq)}`, categoryId: category.id, unitId, title: '[ÖRNEK]', description: '[ÖRNEK]',
          status: 'CLOSED', slaDueAt: new Date(), satisfactionScore: score, closedAt: new Date(Date.now() - closedDaysAgo * DAY),
        },
      });
    };
    await complaint(unitA, 2, 0);
    await complaint(unitA, 4, 0);
    await complaint(unitB, 5, 0);
    await complaint(unitA, 1, 400); // outside any window asked below

    const admin = await staff('ADMIN');
    const res = await http().get('/api/v1/admin/satisfaction/trend?period=month&count=3').set(admin).expect(200);
    const body = res.body as {
      periods: { from: string; complaints: { count: number; avg: number | null }; appointments: { count: number; avg: number | null }; library: { count: number } }[];
      byUnit: { unitId: string; complaints: { count: number; avg: number | null }; appointments: { count: number; avg: number | null } }[];
      byCategory: { categoryName: string; count: number; avg: number | null }[];
    };
    expect(body.periods).toHaveLength(3);
    expect(body.periods[0].from < body.periods[2].from).toBe(true);
    const current = body.periods[2];
    expect(current.complaints).toEqual({ count: 3, avg: 3.67 });
    expect(current.appointments).toEqual({ count: 1, avg: 4 }); // rated in the first test
    expect(current.library.count).toBe(1);
    expect(body.byUnit.find((u) => u.unitId === unitA)?.complaints).toEqual({ count: 2, avg: 3 });
    expect(body.byCategory.find((x) => x.categoryName === '[ÖRNEK] Yol')).toMatchObject({ count: 3, avg: 3.67 });

    const manager = await staff('UNIT_MANAGER', [unitA]);
    const mine = (await http().get('/api/v1/admin/satisfaction/trend?period=week&count=2').set(manager).expect(200)).body as typeof body;
    expect(mine.byUnit.map((u) => u.unitId)).toEqual([unitA]);
    expect(mine.periods[1].complaints).toEqual({ count: 2, avg: 3 });
    await http().get(`/api/v1/admin/satisfaction/trend?unitId=${unitB}`).set(manager).expect(404);
    await http().get('/api/v1/admin/satisfaction/trend').set(await staff('STAFF', [unitA])).expect(403);
    await http().get('/api/v1/admin/satisfaction/trend?count=25').set(admin).expect(400);
    expect(await db.prisma.auditLog.count({ where: { action: 'SATISFACTION_TREND_VIEWED' } })).toBeGreaterThanOrEqual(2);
  });
});

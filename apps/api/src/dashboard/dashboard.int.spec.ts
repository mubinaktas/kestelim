import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import type { Role } from '../auth/auth.types';
import { localDateOf } from '../appointments/local-time';
import { createDbTestApp, TestApp } from '../testing/app';
import { createTestDatabase, describeDb, TestDatabase } from '../testing/db';

const HOUR = 3_600_000;

describeDb('Panel dashboard summary on real PostgreSQL (unit-scoped)', () => {
  let db: TestDatabase;
  let t: TestApp;
  let jwt: JwtService;
  let unitA: string;
  let unitB: string;
  let seq = 0;
  const http = () => request(t.app.getHttpServer());

  async function staff(role: Role, unitIds: string[] = []) {
    const u = await db.prisma.user.create({ data: { role, staffUnits: { create: unitIds.map((unitId) => ({ unitId })) } } });
    return { Authorization: `Bearer ${jwt.sign({ sub: u.id, role, typ: 'staff' })}` };
  }

  async function appointment(unitId: string, status: 'BOOKED' | 'COMPLETED' | 'NO_SHOW' | 'CANCELLED_BY_UNIT') {
    seq += 1;
    const service = await db.prisma.service.create({ data: { unitId, name: `[ÖRNEK] Hizmet ${seq}`, durationMinutes: 20 } });
    const startsAt = new Date(Date.now() + HOUR / 2 + seq * 1000);
    const slot = await db.prisma.appointmentSlot.create({
      data: { serviceId: service.id, startsAt, endsAt: new Date(startsAt.getTime() + 20 * 60_000), capacity: 5 },
    });
    const user = await db.prisma.user.create({ data: { phoneE164: `+90538${String(seq).padStart(7, '0')}` } });
    await db.prisma.appointment.create({ data: { userId: user.id, slotId: slot.id, serviceId: service.id, unitId, code: 'ACD347', status } });
  }

  async function complaint(unitId: string | null, extra: { slaDueAt?: Date; status?: 'RECEIVED' | 'RESOLVED'; score?: number; flagged?: boolean } = {}) {
    seq += 1;
    const category = await db.prisma.complaintCategory.create({ data: { slug: `kat-${seq}`, name: `[ÖRNEK] Kategori ${seq}` } });
    await db.prisma.complaint.create({
      data: {
        trackingNo: `KST-2026-${String(seq).padStart(6, '0')}`,
        categoryId: category.id,
        title: '[ÖRNEK] Başlık',
        description: '[ÖRNEK] Açıklama',
        unitId,
        status: extra.status ?? 'RECEIVED',
        slaDueAt: extra.slaDueAt ?? new Date(Date.now() + 48 * HOUR),
        satisfactionScore: extra.score ?? null,
        resolvedAt: extra.status === 'RESOLVED' ? new Date() : null,
        moderationStatus: extra.flagged ? 'FLAGGED' : 'CLEAN',
      },
    });
  }

  beforeAll(async () => {
    db = await createTestDatabase();
    t = await createDbTestApp(db.url);
    jwt = t.app.get(JwtService);
    unitA = (await db.prisma.unit.create({ data: { name: '[ÖRNEK] Birim A' } })).id;
    unitB = (await db.prisma.unit.create({ data: { name: '[ÖRNEK] Birim B' } })).id;

    await appointment(unitA, 'BOOKED');
    await appointment(unitA, 'COMPLETED');
    await appointment(unitA, 'CANCELLED_BY_UNIT');
    await appointment(unitB, 'NO_SHOW');
    await complaint(unitA);
    await complaint(unitA, { slaDueAt: new Date(Date.now() - HOUR) });
    await complaint(unitA, { status: 'RESOLVED', score: 4 });
    await complaint(unitB, { status: 'RESOLVED', score: 1, flagged: true });
    await complaint(null);
  }, 90_000);

  afterAll(async () => {
    await t?.app.close();
    await db?.drop();
  });

  it('staff of unit A only sees unit A numbers', async () => {
    const res = await http().get('/api/v1/admin/dashboard/summary').set(await staff('STAFF', [unitA])).expect(200);
    expect(res.body).toMatchObject({
      date: localDateOf(new Date()),
      scope: 'OWN_UNITS',
      appointments: { total: 3, booked: 1, completed: 1, noShow: 0, cancelled: 1 },
      complaints: { receivedToday: 3, open: 2, slaOverdue: 1, awaitingModeration: 0 },
      satisfaction: { last30DaysAverage: 4, ratings: 1 },
    });
  });

  it('admins see every unit, including complaints not yet routed to a unit', async () => {
    const res = await http().get('/api/v1/admin/dashboard/summary').set(await staff('ADMIN')).expect(200);
    expect(res.body).toMatchObject({
      scope: 'ALL_UNITS',
      appointments: { total: 4, noShow: 1 },
      complaints: { receivedToday: 5, open: 3, slaOverdue: 1, awaitingModeration: 1 },
      satisfaction: { last30DaysAverage: 2.5, ratings: 2 },
    });
  });

  it('staff without units get zeros; content editors and citizens are refused', async () => {
    const res = await http().get('/api/v1/admin/dashboard/summary').set(await staff('STAFF')).expect(200);
    expect(res.body).toMatchObject({ appointments: { total: 0 }, complaints: { open: 0 }, satisfaction: { last30DaysAverage: null } });
    await http().get('/api/v1/admin/dashboard/summary').set(await staff('CONTENT_EDITOR')).expect(403);
    await http().get('/api/v1/admin/dashboard/summary').expect(401);
    await http().get('/api/v1/admin/dashboard/summary?date=yarın').set(await staff('ADMIN')).expect(400);
  });
});

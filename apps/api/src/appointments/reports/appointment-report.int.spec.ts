import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import type { Role } from '../../auth/auth.types';
import { createDbTestApp, TestApp } from '../../testing/app';
import { createTestDatabase, describeDb, TestDatabase } from '../../testing/db';
import { unzip } from '../../testing/unzip';
import { localInstant } from '../local-time';

interface Counts {
  total: number;
  booked: number;
  completed: number;
  noShow: number;
  cancelledByUser: number;
  cancelledByUnit: number;
  offeredCapacity: number;
  utilizationPct: number | null;
  noShowRatePct: number | null;
}
interface Report {
  from: string;
  to: string;
  period: string;
  totals: Counts & { byChannel: Record<string, number> };
  units: (Counts & { unitId: string; name: string })[];
  services: (Counts & { name: string; unitName: string })[];
  days: { date: string; total: number; completed: number; noShow: number; cancelled: number }[];
  hours: { hour: number; appointments: number; libraryReservations: number }[];
  library: { name: string; total: number; checkedIn: number; noShow: number; noShowRatePct: number | null; usedHours: number }[];
}
const rep = (r: { body: unknown }) => r.body as Report;

/** A fixed past week (Mon 2026-11-02 … Sun 2026-11-08) so statuses can be anything. */
const WEEK_DAY = '2026-11-04';

describeDb('Appointment reports on real PostgreSQL (counts, scope, exports)', () => {
  let db: TestDatabase;
  let t: TestApp;
  let jwt: JwtService;
  let unitA: string;
  let unitB: string;
  let library: string;
  let seq = 0;
  const http = () => request(t.app.getHttpServer());

  async function staff(role: Role, unitIds: string[] = []) {
    const u = await db.prisma.user.create({ data: { role, staffUnits: { create: unitIds.map((unitId) => ({ unitId })) } } });
    return { Authorization: `Bearer ${jwt.sign({ sub: u.id, role, typ: 'staff' })}` };
  }

  async function citizen() {
    seq += 1;
    return (await db.prisma.user.create({ data: { phoneE164: `+90539${String(seq).padStart(7, '0')}`, fullName: '[ÖRNEK] Gizli Ad' } })).id;
  }

  /** One slot at local date/minute with the given appointment statuses. */
  async function slot(serviceId: string, unitId: string, date: string, minute: number, capacity: number, statuses: string[], channel = 'APP') {
    const startsAt = localInstant(date, minute);
    const s = await db.prisma.appointmentSlot.create({
      data: { serviceId, startsAt, endsAt: new Date(startsAt.getTime() + 20 * 60_000), capacity, bookedCount: statuses.length },
    });
    for (const status of statuses) {
      seq += 1;
      await db.prisma.appointment.create({
        data: {
          userId: await citizen(),
          slotId: s.id,
          serviceId,
          unitId,
          code: `R${seq}`,
          status: status as 'BOOKED',
          channel: channel as 'APP',
          note: 'kişisel not — rapora girmemeli',
        },
      });
    }
  }

  beforeAll(async () => {
    db = await createTestDatabase();
    t = await createDbTestApp(db.url);
    jwt = t.app.get(JwtService);
    unitA = (await db.prisma.unit.create({ data: { name: '[ÖRNEK] Zabıta' } })).id;
    unitB = (await db.prisma.unit.create({ data: { name: '[ÖRNEK] İmar' } })).id;
    library = (await db.prisma.unit.create({ data: { name: '[ÖRNEK] Kütüphane' } })).id;
    const svcA = (await db.prisma.service.create({ data: { unitId: unitA, name: '[ÖRNEK] Ruhsat', durationMinutes: 20 } })).id;
    const svcB = (await db.prisma.service.create({ data: { unitId: unitB, name: '[ÖRNEK] İmar durumu', durationMinutes: 20 } })).id;

    await slot(svcA, unitA, '2026-11-02', 9 * 60, 4, ['COMPLETED', 'COMPLETED', 'NO_SHOW', 'CANCELLED_BY_USER']);
    await slot(svcA, unitA, '2026-11-03', 10 * 60, 2, ['COMPLETED'], 'PHONE');
    await slot(svcA, unitA, '2026-11-08', 23 * 60 + 30, 2, ['CANCELLED_BY_UNIT']); // Sunday 23:30 Istanbul: still this week
    await slot(svcA, unitA, '2026-11-09', 9 * 60, 5, ['COMPLETED']); // next week: excluded
    await slot(svcB, unitB, '2026-11-04', 9 * 60, 2, ['COMPLETED', 'NO_SHOW']);

    const desk = (await db.prisma.libraryResource.create({ data: { unitId: library, type: 'DESK', name: 'Masa 1' } })).id;
    const res = async (date: string, minute: number, minutes: number, status: string) => {
      const startsAt = localInstant(date, minute);
      await db.prisma.libraryReservation.create({
        data: { resourceId: desk, unitId: library, userId: await citizen(), startsAt, endsAt: new Date(startsAt.getTime() + minutes * 60_000), code: 'ACD347', status: status as 'BOOKED' },
      });
    };
    await res('2026-11-02', 10 * 60, 120, 'COMPLETED');
    await res('2026-11-02', 14 * 60, 60, 'RELEASED_NO_SHOW');
    await res('2026-11-03', 10 * 60, 90, 'COMPLETED');
  }, 90_000);

  afterAll(async () => {
    await t?.app.close();
    await db?.drop();
  });

  it('admin: weekly totals, capacity use, no-show rate, channels, days, busiest hours and library use', async () => {
    const r = rep(await http().get(`/api/v1/admin/appointment-reports/summary?period=week&date=${WEEK_DAY}`).set(await staff('ADMIN')).expect(200));
    expect(r).toMatchObject({ period: 'week', from: '2026-11-02', to: '2026-11-08' });
    expect(r.totals).toMatchObject({ total: 8, completed: 4, noShow: 2, cancelledByUser: 1, cancelledByUnit: 1, booked: 0, offeredCapacity: 10 });
    expect(r.totals.utilizationPct).toBe(60); // (4 + 2) / 10
    expect(r.totals.noShowRatePct).toBe(33.3); // 2 / 6
    expect(r.totals.byChannel).toMatchObject({ APP: 7, PHONE: 1 });
    expect(r.units.map((u) => [u.name, u.total])).toEqual([
      ['[ÖRNEK] İmar', 2],
      ['[ÖRNEK] Zabıta', 6],
    ]);
    expect(r.days).toHaveLength(7);
    expect(r.days.find((d) => d.date === '2026-11-08')).toMatchObject({ total: 1, cancelled: 1 });
    expect(r.hours[9].appointments).toBe(5); // cancelled ones are not "busy"
    expect(r.hours[10]).toMatchObject({ appointments: 1, libraryReservations: 2 });
    expect(r.library).toEqual([expect.objectContaining({ name: '[ÖRNEK] Kütüphane', total: 3, checkedIn: 2, noShow: 1, noShowRatePct: 33.3, usedHours: 3.5 })]);
    expect(JSON.stringify(r)).not.toContain('Gizli Ad');
    expect(JSON.stringify(r)).not.toContain('kişisel not');
  });

  it('a unit manager sees only their unit; other units are 404, desk staff 403', async () => {
    const managerA = await staff('UNIT_MANAGER', [unitA]);
    const r = rep(await http().get(`/api/v1/admin/appointment-reports/summary?date=${WEEK_DAY}`).set(managerA).expect(200));
    expect(r.units.map((u) => u.unitId)).toEqual([unitA]);
    expect(r.totals.total).toBe(6);
    expect(r.library).toEqual([]);
    await http().get(`/api/v1/admin/appointment-reports/summary?unitId=${unitB}`).set(managerA).expect(404);
    await http().get('/api/v1/admin/appointment-reports/summary').set(await staff('STAFF', [unitA])).expect(403);
    await http().get('/api/v1/admin/appointment-reports/summary').set(await staff('CONTENT_EDITOR')).expect(403);
    const librarian = rep(await http().get(`/api/v1/admin/appointment-reports/summary?date=${WEEK_DAY}`).set(await staff('LIBRARY_STAFF', [library])).expect(200));
    expect(librarian.totals.total).toBe(0);
    expect(librarian.library).toHaveLength(1);
  });

  it('monthly and custom ranges; invalid ranges are 400', async () => {
    const admin = await staff('ADMIN');
    const month = rep(await http().get('/api/v1/admin/appointment-reports/summary?period=month&date=2026-11-20').set(admin).expect(200));
    expect(month).toMatchObject({ from: '2026-11-01', to: '2026-11-30' });
    expect(month.totals.total).toBe(9);
    const custom = rep(await http().get(`/api/v1/admin/appointment-reports/summary?from=2026-11-04&to=2026-11-04&unitId=${unitB}`).set(admin).expect(200));
    expect(custom.totals).toMatchObject({ total: 2, completed: 1, noShow: 1 });
    await http().get('/api/v1/admin/appointment-reports/summary?from=2026-11-04').set(admin).expect(400);
    await http().get('/api/v1/admin/appointment-reports/summary?period=year').set(admin).expect(400);
  });

  it('CSV and XLSX exports are aggregates only and are audit-logged', async () => {
    const admin = await staff('ADMIN');
    const csv = await http().get(`/api/v1/admin/appointment-reports/export.csv?date=${WEEK_DAY}`).set(admin).expect(200);
    expect(csv.headers['content-type']).toContain('text/csv');
    expect(csv.headers['content-disposition']).toContain('kestelim-randevu-raporu-2026-11-02_2026-11-08.csv');
    const lines = csv.text.replace(/^\uFEFF/, '').trim().split('\r\n');
    expect(lines[0]).toBe('Birim;Hizmet;Toplam;Bekleyen;Gerçekleşen;Gelmedi;Vatandaş iptali;Birim iptali;Açılan kontenjan;Doluluk (%);Gelmeme oranı (%)');
    expect(lines).toContain('[ÖRNEK] Zabıta;[ÖRNEK] Ruhsat;6;0;3;1;1;1;8;50;25');

    const xlsx = await http()
      .get(`/api/v1/admin/appointment-reports/export.xlsx?date=${WEEK_DAY}`)
      .set(admin)
      .buffer(true)
      .parse((res, cb) => {
        const chunks: Buffer[] = [];
        res.on('data', (c: Buffer) => chunks.push(c));
        res.on('end', () => cb(null, Buffer.concat(chunks)));
      })
      .expect(200);
    expect(xlsx.headers['content-type']).toContain('spreadsheetml');
    const files = unzip(xlsx.body as Buffer);
    expect(files.get('xl/workbook.xml')).toContain('name="Hizmetler"');
    expect(files.get('xl/worksheets/sheet3.xml')).toContain('[ÖRNEK] İmar durumu');
    expect([...files.values()].join('')).not.toContain('Gizli Ad');

    const audits = await db.prisma.auditLog.count({ where: { action: 'APPOINTMENT_REPORT_EXPORTED' } });
    expect(audits).toBe(2);
  });
});

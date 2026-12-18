import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { Role } from '../../auth/auth.types';
import { PushSender, RecordingPushSender } from '../../notifications/push-sender';
import { createDbTestApp, TestApp } from '../../testing/app';
import { createTestDatabase, describeDb, TestDatabase } from '../../testing/db';
import { localDateOf } from '../local-time';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

describeDb('Panel appointment endpoints on real PostgreSQL (scope, desk work, closures)', () => {
  let db: TestDatabase;
  let t: TestApp;
  let jwt: JwtService;
  const push = new RecordingPushSender();
  const http = () => request(t.app.getHttpServer());
  let seq = 0;

  let unitA: string;
  let unitB: string;
  let serviceA: string;
  let serviceB: string;

  async function staff(role: Role, unitIds: string[] = []) {
    const u = await db.prisma.user.create({
      data: { role, fullName: `[ÖRNEK] ${role}`, staffUnits: { create: unitIds.map((unitId) => ({ unitId })) } },
    });
    return { Authorization: `Bearer ${jwt.sign({ sub: u.id, role, typ: 'staff' })}` };
  }

  async function citizen(withPush = true) {
    seq += 1;
    const u = await db.prisma.user.create({
      data: {
        phoneE164: `+90534${String(seq).padStart(7, '0')}`,
        fullName: '[ÖRNEK] Vatandaş',
        ...(withPush ? { devices: { create: { installationId: `inst-${seq}-xxxx`, platform: 'ANDROID', fcmToken: `tok-${seq}` } } } : {}),
      },
    });
    return { id: u.id, auth: { Authorization: `Bearer ${jwt.sign({ sub: u.id, role: 'CITIZEN', typ: 'citizen' })}` } };
  }

  async function slot(serviceId: string, startsInMs: number, capacity = 2) {
    seq += 1;
    const startsAt = new Date(Date.now() + startsInMs + seq * 1000);
    return db.prisma.appointmentSlot.create({ data: { serviceId, startsAt, endsAt: new Date(startsAt.getTime() + 20 * 60_000), capacity } });
  }

  async function bookAs(c: { auth: Record<string, string> }, slotId: string) {
    const res = await http().post('/api/v1/appointments').set(c.auth).set('Idempotency-Key', randomUUID()).send({ slotId }).expect(201);
    return res.body as { id: string; code: string; qrPayload: string };
  }

  beforeAll(async () => {
    db = await createTestDatabase();
    t = await createDbTestApp(db.url, {}, [[PushSender, push]]);
    jwt = t.app.get(JwtService);
    unitA = (await db.prisma.unit.create({ data: { name: '[ÖRNEK] Birim A' } })).id;
    unitB = (await db.prisma.unit.create({ data: { name: '[ÖRNEK] Birim B' } })).id;
    serviceA = (await db.prisma.service.create({ data: { unitId: unitA, name: '[ÖRNEK] Hizmet A', durationMinutes: 20 } })).id;
    serviceB = (await db.prisma.service.create({ data: { unitId: unitB, name: '[ÖRNEK] Hizmet B', durationMinutes: 20 } })).id;
  }, 90_000);

  afterAll(async () => {
    await t?.app.close();
    await db?.drop();
  });

  beforeEach(() => push.sent.splice(0));

  it('staff of unit A cannot read or act on unit B (403 on unit routes, 404 on records)', async () => {
    const staffA = await staff('STAFF', [unitA]);
    const c = await citizen();
    const s = await slot(serviceB, 3 * DAY);
    const a = await bookAs(c, s.id);
    const date = localDateOf(s.startsAt);

    await http().get(`/api/v1/admin/units/${unitB}/appointments?date=${date}`).set(staffA).expect(403);
    await http().post(`/api/v1/admin/appointments/${a.id}/cancel`).set(staffA).send({ reason: 'deneme' }).expect(404);
    await http().post(`/api/v1/admin/appointments/${a.id}/no-show`).set(staffA).expect(404);
    await http().post('/api/v1/admin/appointments/check-in').set(staffA).send({ qrPayload: a.qrPayload }).expect(404);
    await http().patch(`/api/v1/admin/services/${serviceB}`).set(await staff('UNIT_MANAGER', [unitA])).send({ description: 'x' }).expect(404);
    await http().post('/api/v1/admin/slot-exceptions').set(await staff('UNIT_MANAGER', [unitA])).send({
      unitId: unitB,
      startsAt: new Date().toISOString(),
      endsAt: new Date(Date.now() + HOUR).toISOString(),
      reason: 'deneme',
    }).expect(404);

    const units = await http().get('/api/v1/admin/units').set(staffA).expect(200);
    expect((units.body as { id: string }[]).map((u) => u.id)).toEqual([unitA]);
    // Content editors and citizens get nothing here.
    await http().get(`/api/v1/admin/units/${unitA}/appointments?date=${date}`).set(await staff('CONTENT_EDITOR')).expect(403);
    await http().get(`/api/v1/admin/units/${unitA}/appointments?date=${date}`).set(c.auth).expect(401);
  });

  it('only admins create units; managers create services and templates in their own unit', async () => {
    const admin = await staff('ADMIN');
    const managerA = await staff('UNIT_MANAGER', [unitA]);
    await http().post('/api/v1/admin/units').set(managerA).send({ name: '[ÖRNEK] Yeni Birim' }).expect(403);
    const created = await http().post('/api/v1/admin/units').set(admin).send({ name: '[ÖRNEK] Yeni Birim', source: 'kestel.bel.tr' }).expect(201);
    await http().post('/api/v1/admin/units').set(admin).send({ name: '[ÖRNEK] Yeni Birim' }).expect(409);

    const service = await http()
      .post(`/api/v1/admin/units/${unitA}/services`)
      .set(managerA)
      .send({ name: '[ÖRNEK] Ruhsat danışma', durationMinutes: 15, requiredDocuments: ['Tapu fotokopisi'], bookingRules: { maxPerDay: 1 } })
      .expect(201);
    const serviceId = (service.body as { id: string }).id;
    await http().post(`/api/v1/admin/units/${unitA}/services`).set(managerA).send({ name: 'x y', durationMinutes: 15, bookingRules: { maxPerDay: 0 } }).expect(400);
    await http().post(`/api/v1/admin/units/${(created.body as { id: string }).id}/services`).set(managerA).send({ name: 'x y', durationMinutes: 15 }).expect(403);

    const from = localDateOf(new Date());
    await http()
      .put(`/api/v1/admin/services/${serviceId}/templates`)
      .set(managerA)
      .send({ templates: [0, 1, 2, 3, 4].map((weekday) => ({ weekday, startMinute: 510, endMinute: 600, slotMinutes: 15, capacity: 2, activeFrom: from })) })
      .expect(200);
    await http()
      .put(`/api/v1/admin/services/${serviceId}/templates`)
      .set(managerA)
      .send({ templates: [{ weekday: 0, startMinute: 600, endMinute: 510, slotMinutes: 15, capacity: 2, activeFrom: from }] })
      .expect(400);
    const gen = await http().post(`/api/v1/admin/services/${serviceId}/slots/generate`).set(managerA).send({ days: 14 }).expect(200);
    expect((gen.body as { created: number }).created).toBeGreaterThan(0);

    const audit = await db.prisma.auditLog.findMany({ where: { action: { in: ['UNIT_CREATED', 'SERVICE_CREATED', 'SLOT_TEMPLATES_REPLACED', 'SLOTS_GENERATED'] } } });
    expect(new Set(audit.map((a) => a.action)).size).toBe(4);
  });

  it('day list → QR check-in → COMPLETED; wrong code and wrong day are refused', async () => {
    const desk = await staff('STAFF', [unitA]);
    const c = await citizen();
    const today = await slot(serviceA, 30 * 60_000 + 0, 2);
    // A slot later today (minLeadMinutes = 15): only check-in on its own day is allowed.
    const a = await bookAs(c, today.id);

    const list = await http().get(`/api/v1/admin/units/${unitA}/appointments?date=${localDateOf(today.startsAt)}`).set(desk).expect(200);
    expect(list.body).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: a.id, status: 'BOOKED', citizen: { fullName: '[ÖRNEK] Vatandaş', phone: expect.stringMatching(/^\+90534/) as unknown } })]),
    );

    await http().post('/api/v1/admin/appointments/check-in').set(desk).send({ appointmentId: a.id, code: 'AAAAAA' }).expect(400);
    const done = await http().post('/api/v1/admin/appointments/check-in').set(desk).send({ qrPayload: a.qrPayload }).expect(200);
    expect(done.body).toMatchObject({ status: 'COMPLETED' });
    await http().post('/api/v1/admin/appointments/check-in').set(desk).send({ qrPayload: a.qrPayload }).expect(409);

    const later = await slot(serviceA, 3 * DAY, 2);
    const c2 = await citizen();
    const b = await bookAs(c2, later.id);
    const wrongDay = await http().post('/api/v1/admin/appointments/check-in').set(desk).send({ qrPayload: b.qrPayload }).expect(409);
    expect(wrongDay.body).toMatchObject({ code: 'CHECKIN_WRONG_DAY' });
    expect(await db.prisma.auditLog.count({ where: { action: 'APPOINTMENT_CHECKED_IN', entityId: null } })).toBe(0);
  });

  it('no-show only after the start; it counts toward the citizen’s no-show limit', async () => {
    const desk = await staff('STAFF', [unitA]);
    const c = await citizen();
    const s = await slot(serviceA, 3 * DAY);
    const a = await bookAs(c, s.id);
    const early = await http().post(`/api/v1/admin/appointments/${a.id}/no-show`).set(desk).expect(409);
    expect(early.body).toMatchObject({ code: 'NO_SHOW_TOO_EARLY' });
    await db.prisma.appointmentSlot.update({ where: { id: s.id }, data: { startsAt: new Date(Date.now() - HOUR), endsAt: new Date(Date.now() - HOUR + 20 * 60_000) } });
    await http().post(`/api/v1/admin/appointments/${a.id}/no-show`).set(desk).expect(200);
    expect((await db.prisma.appointment.findUniqueOrThrow({ where: { id: a.id } })).status).toBe('NO_SHOW');
  });

  it('unit cancellation frees the seat and always notifies the citizen', async () => {
    const desk = await staff('STAFF', [unitA]);
    const c = await citizen();
    await db.prisma.user.update({ where: { id: c.id }, data: { notifPrefs: { appointmentReminders: false } } });
    const s = await slot(serviceA, 3 * DAY, 1);
    const a = await bookAs(c, s.id);
    const res = await http().post(`/api/v1/admin/appointments/${a.id}/cancel`).set(desk).send({ reason: 'Personel izni' }).expect(200);
    expect(res.body).toMatchObject({ status: 'CANCELLED_BY_UNIT' });
    expect((await db.prisma.appointmentSlot.findUniqueOrThrow({ where: { id: s.id } })).bookedCount).toBe(0);
    expect(push.sent).toHaveLength(1);
    expect(push.sent[0].message).toMatchObject({ title: 'Randevunuz iptal edildi', data: { type: 'appointment', id: a.id } });
    expect(push.sent[0].message.body).toContain('Personel izni');
  });

  it('a slot exception closes slots, cancels bookings in one go and notifies everyone affected', async () => {
    const manager = await staff('UNIT_MANAGER', [unitA]);
    const s1 = await slot(serviceA, 10 * DAY, 3);
    const s2 = await slot(serviceA, 10 * DAY + HOUR, 3);
    const outside = await slot(serviceA, 12 * DAY, 3);
    const citizens = await Promise.all([citizen(), citizen(), citizen()]);
    await bookAs(citizens[0], s1.id);
    await bookAs(citizens[1], s2.id);
    const keep = await bookAs(citizens[2], outside.id);

    const res = await http()
      .post('/api/v1/admin/slot-exceptions')
      .set(manager)
      .send({ unitId: unitA, startsAt: new Date(s1.startsAt.getTime() - 60_000).toISOString(), endsAt: new Date(s2.endsAt.getTime() + 60_000).toISOString(), reason: 'Resmî tatil' })
      .expect(201);
    expect(res.body).toMatchObject({ closedSlots: 2, cancelledAppointments: 2 });
    expect(push.sent).toHaveLength(2);

    const closed = await db.prisma.appointmentSlot.findMany({ where: { id: { in: [s1.id, s2.id] } } });
    expect(closed.every((x) => x.status === 'CLOSED' && x.bookedCount === 0)).toBe(true);
    expect((await db.prisma.appointment.findUniqueOrThrow({ where: { id: keep.id } })).status).toBe('BOOKED');
    // The closed slot can no longer be booked.
    const c = await citizen();
    await http().post('/api/v1/appointments').set(c.auth).set('Idempotency-Key', randomUUID()).send({ slotId: s1.id }).expect(409);
  });

  it('closures: listed per unit, lifted by a manager; overlapping closures keep their slots shut; bookings stay cancelled (K-109)', async () => {
    const manager = await staff('UNIT_MANAGER', [unitA]);
    const s1 = await slot(serviceA, 20 * DAY, 3);
    const s2 = await slot(serviceA, 20 * DAY + HOUR, 3);
    const c = await citizen();
    const booked = await bookAs(c, s1.id);
    const at = (d: Date, deltaMs: number) => new Date(d.getTime() + deltaMs).toISOString();

    const wide = await http()
      .post('/api/v1/admin/slot-exceptions')
      .set(manager)
      .send({ unitId: unitA, startsAt: at(s1.startsAt, -60_000), endsAt: at(s2.endsAt, 60_000), reason: 'Toplantı' })
      .expect(201);
    // A second, narrower closure over s2 only.
    await http()
      .post('/api/v1/admin/slot-exceptions')
      .set(manager)
      .send({ unitId: unitA, serviceId: serviceA, startsAt: at(s2.startsAt, -60_000), endsAt: at(s2.endsAt, 60_000), reason: 'Eğitim' })
      .expect(201);

    const list = await http().get(`/api/v1/admin/units/${unitA}/slot-exceptions`).set(manager).expect(200);
    const reasons = (list.body as { reason: string }[]).map((e) => e.reason);
    expect(reasons).toEqual(expect.arrayContaining(['Toplantı', 'Eğitim']));
    await http().get(`/api/v1/admin/units/${unitA}/slot-exceptions`).set(await staff('STAFF', [unitB])).expect(403);
    await http().delete(`/api/v1/admin/slot-exceptions/${(wide.body as { id: string }).id}`).set(await staff('UNIT_MANAGER', [unitB])).expect(404);
    await http().delete(`/api/v1/admin/slot-exceptions/${(wide.body as { id: string }).id}`).set(await staff('STAFF', [unitA])).expect(403);

    const lifted = await http().delete(`/api/v1/admin/slot-exceptions/${(wide.body as { id: string }).id}`).set(manager).expect(200);
    expect(lifted.body).toEqual({ id: (wide.body as { id: string }).id, reopenedSlots: 1 });
    const after = await db.prisma.appointmentSlot.findMany({ where: { id: { in: [s1.id, s2.id] } }, orderBy: { startsAt: 'asc' } });
    expect(after.map((x) => x.status)).toEqual(['OPEN', 'CLOSED']);
    expect((await db.prisma.appointment.findUniqueOrThrow({ where: { id: booked.id } })).status).toBe('CANCELLED_BY_UNIT');
    expect(await db.prisma.auditLog.count({ where: { action: 'SLOT_EXCEPTION_DELETED' } })).toBe(1);
    await http().delete(`/api/v1/admin/slot-exceptions/${(wide.body as { id: string }).id}`).set(manager).expect(404);
  });

  it('one service for the edit form; service name clashes have their own code (K-109)', async () => {
    const manager = await staff('UNIT_MANAGER', [unitA]);
    const one = await http().get(`/api/v1/admin/services/${serviceA}`).set(manager).expect(200);
    expect(one.body).toMatchObject({ id: serviceA, unitId: unitA });
    expect(Array.isArray((one.body as { templates: unknown[] }).templates)).toBe(true);
    await http().get(`/api/v1/admin/services/${serviceB}`).set(manager).expect(404);

    const name = (one.body as { name: string }).name;
    const clash = await http().post(`/api/v1/admin/units/${unitA}/services`).set(manager).send({ name, durationMinutes: 20 }).expect(409);
    expect((clash.body as { code: string }).code).toBe('SERVICE_NAME_TAKEN');
  });

  it('editing units and services: admins edit units (source date stamped), managers only their own services (K-129)', async () => {
    const admin = await staff('ADMIN');
    const managerA = await staff('UNIT_MANAGER', [unitA]);

    // Units: admins only; a manager is stopped even for their own unit; unknown unit 404; name clash 409.
    await http().patch(`/api/v1/admin/units/${unitA}`).set(managerA).send({ phone: '0224 000 00 00' }).expect(403);
    const edited = await http().patch(`/api/v1/admin/units/${unitA}`).set(admin).send({ source: 'kestel.bel.tr (telefonla doğrulandı)' }).expect(200);
    expect((edited.body as { sourceCheckedAt: string | null }).sourceCheckedAt).toBeTruthy();
    await http().patch('/api/v1/admin/units/0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b').set(admin).send({ source: 'x' }).expect(404);
    expect((await http().patch(`/api/v1/admin/units/${unitA}`).set(admin).send({ name: '[ÖRNEK] Birim B' }).expect(409)).body).toMatchObject({ code: 'UNIT_NAME_TAKEN' });

    // Services: another unit's service does not exist for this manager — edit, templates and generation alike.
    await http().patch(`/api/v1/admin/services/${serviceB}`).set(managerA).send({ durationMinutes: 30 }).expect(404);
    await http().put(`/api/v1/admin/services/${serviceB}/templates`).set(managerA).send({ templates: [] }).expect(404);
    await http().post(`/api/v1/admin/services/${serviceB}/slots/generate`).set(managerA).send({ days: 7 }).expect(404);
    expect((await db.prisma.service.findUniqueOrThrow({ where: { id: serviceB } })).durationMinutes).toBe(20);

    const extra = (await http().post(`/api/v1/admin/units/${unitA}/services`).set(managerA).send({ name: '[ÖRNEK] Düzenlenecek', durationMinutes: 15 }).expect(201)).body as { id: string };
    const saved = await http().patch(`/api/v1/admin/services/${extra.id}`).set(managerA).send({ durationMinutes: 25, bookingRules: { maxPerDay: 2 } }).expect(200);
    expect(saved.body).toMatchObject({ durationMinutes: 25, bookingRules: { maxPerDay: 2 } });
    await http().patch(`/api/v1/admin/services/${extra.id}`).set(managerA).send({ bookingRules: { maxPerDay: 0 } }).expect(400);
    expect((await http().patch(`/api/v1/admin/services/${extra.id}`).set(managerA).send({ name: '[ÖRNEK] Hizmet A' }).expect(409)).body).toMatchObject({ code: 'SERVICE_NAME_TAKEN' });
  });

  it('phone booking: creates or reuses the citizen by number, same rules, idempotent, notifies', async () => {
    const desk = await staff('STAFF', [unitA]);
    const s = await slot(serviceA, 4 * DAY, 2);
    const key = randomUUID();
    const body = { phone: '0535 000 11 22', fullName: 'Hatice Teyze', slotId: s.id };
    const first = await http().post('/api/v1/admin/appointments').set(desk).set('Idempotency-Key', key).send(body).expect(201);
    expect(first.body).toMatchObject({ channel: 'PHONE', status: 'BOOKED' });
    const again = await http().post('/api/v1/admin/appointments').set(desk).set('Idempotency-Key', key).send(body).expect(201);
    expect((again.body as { id: string }).id).toBe((first.body as { id: string }).id);

    const user = await db.prisma.user.findUniqueOrThrow({ where: { phoneE164: '+905350001122' } });
    expect(user).toMatchObject({ fullName: 'Hatice Teyze', kvkkConsentAt: null });
    const appt = await db.prisma.appointment.findUniqueOrThrow({ where: { id: (first.body as { id: string }).id } });
    expect(appt.createdById).not.toBeNull();

    // Another unit's slot is out of scope; bad numbers are refused.
    const other = await slot(serviceB, 4 * DAY, 2);
    await http().post('/api/v1/admin/appointments').set(desk).set('Idempotency-Key', randomUUID()).send({ ...body, slotId: other.id }).expect(404);
    await http().post('/api/v1/admin/appointments').set(desk).set('Idempotency-Key', randomUUID()).send({ ...body, phone: '0224 111 22 33' }).expect(400);
  });
});

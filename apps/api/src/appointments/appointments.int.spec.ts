import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { createDbTestApp, TestApp } from '../testing/app';
import { createTestDatabase, describeDb, TestDatabase } from '../testing/db';
import { AppointmentStore } from './appointment.store';
import { addDays, localDateOf, localInstant, weekdayOf } from './local-time';
import { SlotGenerationService } from './slot-generation.service';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

describeDb('Appointments on real PostgreSQL (atomic booking, idempotency, rules, IDOR)', () => {
  let db: TestDatabase;
  let t: TestApp;
  let jwt: JwtService;
  let unitId: string;
  let serviceId: string;
  let phoneSeq = 0;
  const http = () => request(t.app.getHttpServer());

  async function citizen(): Promise<{ id: string; auth: { Authorization: string } }> {
    phoneSeq += 1;
    const u = await db.prisma.user.create({ data: { phoneE164: `+90532${String(phoneSeq).padStart(7, '0')}` } });
    return { id: u.id, auth: { Authorization: `Bearer ${jwt.sign({ sub: u.id, role: 'CITIZEN', typ: 'citizen' })}` } };
  }

  let slotSeq = 0;
  async function slot(startsInMs: number, capacity = 1, extra: { serviceId?: string; status?: 'OPEN' | 'CLOSED' } = {}) {
    slotSeq += 1;
    // A few seconds apart so (service, starts_at) stays unique.
    const startsAt = new Date(Date.now() + startsInMs + slotSeq * 1000);
    return db.prisma.appointmentSlot.create({
      data: {
        serviceId: extra.serviceId ?? serviceId,
        startsAt,
        endsAt: new Date(startsAt.getTime() + 20 * 60_000),
        capacity,
        status: extra.status ?? 'OPEN',
      },
    });
  }

  const book = (auth: Record<string, string>, slotId: string, key: string = randomUUID()) =>
    http().post('/api/v1/appointments').set(auth).set('Idempotency-Key', key).send({ slotId });

  beforeAll(async () => {
    db = await createTestDatabase();
    t = await createDbTestApp(db.url);
    jwt = t.app.get(JwtService);
    const unit = await db.prisma.unit.create({ data: { name: '[ÖRNEK] Yazı İşleri Müdürlüğü', address: '[ÖRNEK] Adres' } });
    unitId = unit.id;
    const service = await db.prisma.service.create({
      data: { unitId, name: '[ÖRNEK] Nikâh başvurusu', durationMinutes: 20, requiredDocuments: ['Nüfus cüzdanı'] },
    });
    serviceId = service.id;
  }, 90_000);

  afterAll(async () => {
    await t?.app.close();
    await db?.drop();
  });

  it('1000 concurrent bookings by different citizens on a 10-seat slot: exactly 10 succeed, no double booking', async () => {
    const s = await slot(3 * DAY, 10);
    const users = Array.from({ length: 1000 }, (_, i) => ({ id: randomUUID(), phoneE164: `+90533${String(i).padStart(7, '0')}` }));
    await db.prisma.user.createMany({ data: users });
    const store = t.app.get(AppointmentStore);

    const results = await Promise.all(
      users.map((u, i) =>
        store.book({
          userId: u.id,
          slotId: s.id,
          idempotencyKey: `k-${i}-race`,
          code: 'ACD347',
          now: new Date(),
          channel: 'APP',
          createdById: null,
          note: null,
        }),
      ),
    );

    const kinds = results.reduce<Record<string, number>>((acc, r) => ({ ...acc, [r.kind]: (acc[r.kind] ?? 0) + 1 }), {});
    expect(kinds).toEqual({ created: 10, slot_full: 990 });
    const after = await db.prisma.appointmentSlot.findUniqueOrThrow({ where: { id: s.id } });
    expect(after.bookedCount).toBe(10);
    expect(await db.prisma.appointment.count({ where: { slotId: s.id, status: 'BOOKED' } })).toBe(10);
  }, 120_000);

  it('the database refuses booked_count > capacity even for a buggy writer (CHECK constraint)', async () => {
    const s = await slot(3 * DAY, 1);
    await expect(db.prisma.appointmentSlot.update({ where: { id: s.id }, data: { bookedCount: 2 } })).rejects.toThrow();
  });

  it('HTTP: double tap with the same Idempotency-Key creates one appointment', async () => {
    const c = await citizen();
    const s = await slot(4 * DAY, 5);
    const key = randomUUID();
    const responses = await Promise.all(Array.from({ length: 20 }, () => book(c.auth, s.id, key)));
    expect(responses.every((r) => r.status === 201 || r.status === 200)).toBe(true);
    expect(new Set(responses.map((r) => (r.body as { id: string }).id)).size).toBe(1);
    expect(responses.filter((r) => r.status === 201)).toHaveLength(1);
    expect(responses.find((r) => r.status === 200)?.headers['idempotent-replayed']).toBe('true');
    expect(await db.prisma.appointment.count({ where: { userId: c.id } })).toBe(1);

    // The same key for another slot is a client bug, not a new booking.
    const other = await slot(5 * DAY, 5);
    const reused = await book(c.auth, other.id, key).expect(422);
    expect(reused.body).toMatchObject({ code: 'IDEMPOTENCY_KEY_REUSED' });
  });

  it('HTTP: parallel bookings with different keys still respect "1 active per service"', async () => {
    const c = await citizen();
    const slots = await Promise.all(Array.from({ length: 8 }, (_, i) => slot((6 + i) * DAY, 3)));
    const responses = await Promise.all(slots.map((s) => book(c.auth, s.id)));
    expect(responses.filter((r) => r.status === 201)).toHaveLength(1);
    expect(responses.filter((r) => r.status === 409).every((r) => (r.body as { code: string }).code === 'APPOINTMENT_LIMIT')).toBe(true);
  });

  it('requires a valid Idempotency-Key and a citizen token', async () => {
    const c = await citizen();
    const s = await slot(3 * DAY, 2);
    const res = await http().post('/api/v1/appointments').set(c.auth).send({ slotId: s.id }).expect(400);
    expect(res.body).toMatchObject({ code: 'IDEMPOTENCY_KEY_REQUIRED' });
    await http().post('/api/v1/appointments').set('Idempotency-Key', randomUUID()).send({ slotId: s.id }).expect(401);
  });

  it('IDOR: another citizen cannot see, cancel, move or export my appointment (404)', async () => {
    const a = await citizen();
    const b = await citizen();
    const s = await slot(3 * DAY, 2);
    const created = await book(a.auth, s.id).expect(201);
    const id = (created.body as { id: string }).id;
    const target = await slot(4 * DAY, 2);

    await http().get(`/api/v1/appointments/${id}`).set(b.auth).expect(404);
    await http().get(`/api/v1/appointments/${id}/calendar.ics`).set(b.auth).expect(404);
    await http().post(`/api/v1/appointments/${id}/cancel`).set(b.auth).send({}).expect(404);
    await http().post(`/api/v1/appointments/${id}/reschedule`).set(b.auth).set('Idempotency-Key', randomUUID()).send({ slotId: target.id }).expect(404);
    const mine = await http().get('/api/v1/appointments/mine').set(b.auth).expect(200);
    expect(mine.body).toEqual([]);
    await http().get(`/api/v1/appointments/${id}`).set(a.auth).expect(200);
  });

  it('cancel frees the seat; too close to the start the app cannot cancel', async () => {
    const c = await citizen();
    const s = await slot(3 * DAY, 1);
    const id = ((await book(c.auth, s.id).expect(201)).body as { id: string }).id;
    const cancelled = await http().post(`/api/v1/appointments/${id}/cancel`).set(c.auth).send({ reason: 'işim çıktı' }).expect(200);
    expect(cancelled.body).toMatchObject({ status: 'CANCELLED_BY_USER', changeable: false });
    expect((await db.prisma.appointmentSlot.findUniqueOrThrow({ where: { id: s.id } })).bookedCount).toBe(0);
    await http().post(`/api/v1/appointments/${id}/cancel`).set(c.auth).send({}).expect(409);

    const soon = await slot(HOUR, 1); // default cancelMinMinutes = 120
    const late = ((await book(c.auth, soon.id).expect(201)).body as { id: string; changeable: boolean });
    expect(late.changeable).toBe(false);
    const res = await http().post(`/api/v1/appointments/${late.id}/cancel`).set(c.auth).send({}).expect(409);
    expect(res.body).toMatchObject({ code: 'CANCEL_TOO_LATE' });
  });

  it('reschedule moves the booking atomically; a full target leaves the original intact', async () => {
    const c = await citizen();
    const from = await slot(3 * DAY, 1);
    const to = await slot(4 * DAY, 1);
    const full = await slot(5 * DAY, 1);
    const blocker = await citizen();
    await book(blocker.auth, full.id).expect(201);

    const id = ((await book(c.auth, from.id).expect(201)).body as { id: string }).id;
    const denied = await http().post(`/api/v1/appointments/${id}/reschedule`).set(c.auth).set('Idempotency-Key', randomUUID()).send({ slotId: full.id }).expect(409);
    expect(denied.body).toMatchObject({ code: 'SLOT_FULL' });
    expect((await db.prisma.appointment.findUniqueOrThrow({ where: { id } })).status).toBe('BOOKED');

    const key = randomUUID();
    const moved = await http().post(`/api/v1/appointments/${id}/reschedule`).set(c.auth).set('Idempotency-Key', key).send({ slotId: to.id }).expect(200);
    const newId = (moved.body as { id: string }).id;
    expect(newId).not.toBe(id);
    expect((await db.prisma.appointment.findUniqueOrThrow({ where: { id } })).status).toBe('CANCELLED_BY_USER');
    expect((await db.prisma.appointmentSlot.findUniqueOrThrow({ where: { id: from.id } })).bookedCount).toBe(0);
    expect((await db.prisma.appointmentSlot.findUniqueOrThrow({ where: { id: to.id } })).bookedCount).toBe(1);

    // Retrying the same reschedule replays instead of failing.
    const retry = await http().post(`/api/v1/appointments/${id}/reschedule`).set(c.auth).set('Idempotency-Key', key).send({ slotId: to.id }).expect(200);
    expect((retry.body as { id: string }).id).toBe(newId);
  });

  it('closed, past and too-far slots are not bookable; listing shows their state', async () => {
    const c = await citizen();
    const closed = await slot(3 * DAY, 2, { status: 'CLOSED' });
    expect((await book(c.auth, closed.id).expect(409)).body).toMatchObject({ code: 'SLOT_NOT_AVAILABLE' });
    const past = await slot(-HOUR, 2);
    expect((await book(c.auth, past.id).expect(409)).body).toMatchObject({ code: 'SLOT_NOT_AVAILABLE' });
    const far = await slot(40 * DAY, 2);
    expect((await book(c.auth, far.id).expect(409)).body).toMatchObject({ code: 'SLOT_NOT_AVAILABLE' });

    const day = localDateOf(closed.startsAt);
    const listed = await http().get(`/api/v1/services/${serviceId}/slots?from=${day}&to=${day}`).expect(200);
    expect((listed.body as { id: string; state: string }[]).find((x) => x.id === closed.id)?.state).toBe('CLOSED');
    await http().get(`/api/v1/services/${serviceId}/slots?from=${day}&to=${addDays(day, 40)}`).expect(400);
  });

  it('two recent no-shows block new bookings for a while', async () => {
    const c = await citizen();
    for (const offset of [-10 * DAY, -5 * DAY]) {
      const s = await slot(offset, 1);
      await db.prisma.appointment.create({
        data: { userId: c.id, slotId: s.id, serviceId, unitId, code: 'ACD347', status: 'NO_SHOW' },
      });
    }
    const s = await slot(3 * DAY, 1);
    const res = await book(c.auth, s.id).expect(403);
    expect(res.body).toMatchObject({ code: 'APPOINTMENT_BLOCKED' });
  });

  it('at most 2 appointments on the same day across services', async () => {
    const c = await citizen();
    const services = await Promise.all(
      ['A', 'B', 'C'].map((n) => db.prisma.service.create({ data: { unitId, name: `[ÖRNEK] Hizmet ${n}`, durationMinutes: 15 } })),
    );
    const base = localInstant(addDays(localDateOf(new Date()), 5), 9 * 60).getTime() - Date.now();
    const slots = await Promise.all(services.map((sv, i) => slot(base + i * HOUR, 2, { serviceId: sv.id })));
    await book(c.auth, slots[0].id).expect(201);
    await book(c.auth, slots[1].id).expect(201);
    const third = await book(c.auth, slots[2].id).expect(409);
    expect(third.body).toMatchObject({ code: 'APPOINTMENT_LIMIT', details: { rule: 'maxPerDay' } });
  });

  it('appointment card: QR payload, unit address, .ics export; public catalog lists the service', async () => {
    const c = await citizen();
    const s = await slot(6 * DAY, 2);
    const a = (await book(c.auth, s.id).expect(201)).body as { id: string; code: string; qrPayload: string; unit: { address: string } };
    expect(a.qrPayload).toBe(`KESTELIM:APPT:1:${a.id}:${a.code}`);
    expect(a.unit.address).toBe('[ÖRNEK] Adres');
    const ics = await http().get(`/api/v1/appointments/${a.id}/calendar.ics`).set(c.auth).expect(200);
    expect(ics.headers['content-type']).toContain('text/calendar');
    expect(ics.text).toContain(`UID:${a.id}@kestelim`);
    expect(ics.text).toContain('Gerekli belgeler: Nüfus cüzdanı');

    const units = await http().get('/api/v1/units').expect(200);
    expect((units.body as { id: string }[]).map((u) => u.id)).toContain(unitId);
    const services = await http().get(`/api/v1/units/${unitId}/services`).expect(200);
    expect((services.body as { id: string }[]).map((x) => x.id)).toContain(serviceId);
  });

  it('slot generation expands templates, skips holidays and is idempotent', async () => {
    const service = await db.prisma.service.create({ data: { unitId, name: '[ÖRNEK] Şablonlu hizmet', durationMinutes: 30 } });
    const today = localDateOf(new Date());
    const target = addDays(today, 3);
    await db.prisma.slotTemplate.create({
      data: {
        serviceId: service.id,
        weekday: weekdayOf(target),
        startMinute: 9 * 60,
        endMinute: 11 * 60,
        slotMinutes: 30,
        capacity: 3,
        activeFrom: new Date(`${today}T00:00:00Z`),
      },
    });
    await db.prisma.slotException.create({
      data: { unitId, serviceId: service.id, startsAt: localInstant(target, 10 * 60), endsAt: localInstant(target, 11 * 60), reason: 'Toplantı' },
    });
    const gen = t.app.get(SlotGenerationService);
    const created = await gen.generateForService(service.id, 7);
    expect(created).toBe(2);
    expect(await gen.generateForService(service.id, 7)).toBe(0);
    const rows = await db.prisma.appointmentSlot.findMany({ where: { serviceId: service.id }, orderBy: { startsAt: 'asc' } });
    expect(rows.map((r) => r.startsAt.toISOString())).toEqual([
      localInstant(target, 9 * 60).toISOString(),
      localInstant(target, 9 * 60 + 30).toISOString(),
    ]);
  });
});

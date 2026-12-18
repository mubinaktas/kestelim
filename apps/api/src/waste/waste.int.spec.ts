import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import type { Role } from '../auth/auth.types';
import { istanbulDate } from '../common/istanbul-time';
import { addDays, weekdayOf } from '../markets/market-day';
import { createTestDatabase, describeDb, TestDatabase } from '../testing/db';
import { createDbTestApp, TestApp } from '../testing/app';
import { truncate } from '../testing/truncate';

describeDb('Waste collection on real PostgreSQL (calendar, exceptions, panel + audit)', () => {
  let db: TestDatabase;
  let t: TestApp;
  let editor: Record<string, string>;
  let hood: string;
  let otherHood: string;
  const http = () => request(t.app.getHttpServer());
  const today = istanbulDate(new Date());

  async function staff(role: Role) {
    const u = await db.prisma.user.create({ data: { role, fullName: `[ÖRNEK] ${role}` } });
    return { Authorization: `Bearer ${t.app.get(JwtService).sign({ sub: u.id, role, typ: 'staff' })}` };
  }

  const rule = (over: Record<string, unknown> = {}) => ({
    neighborhoodId: hood,
    type: 'HOUSEHOLD',
    weekday: weekdayOf(addDays(today, 1)),
    timeNote: "[ÖRNEK] 20:00'den sonra çıkarın",
    activeFrom: addDays(today, -30),
    source: '[ÖRNEK] Temizlik İşleri duyurusu',
    sourceCheckedOn: today,
    ...over,
  });

  beforeAll(async () => {
    db = await createTestDatabase();
    t = await createDbTestApp(db.url);
    editor = await staff('CONTENT_EDITOR');
    hood = (await db.prisma.neighborhood.create({ data: { name: '[ÖRNEK] Mahalle A' } })).id;
    otherHood = (await db.prisma.neighborhood.create({ data: { name: '[ÖRNEK] Mahalle B' } })).id;
  }, 90_000);

  afterAll(async () => {
    await t?.app.close();
    await db?.drop();
  });

  beforeEach(() => truncate(db.prisma, ['waste_schedules', 'waste_exceptions']));

  it('calendar: configured flag, weekly rule, district-wide and neighborhood exceptions, moves', async () => {
    const empty = await http().get(`/api/v1/waste-collection?neighborhoodId=${hood}`).expect(200);
    expect(empty.body).toMatchObject({ configured: false, neighborhood: { id: hood } });
    expect((empty.body as { days: unknown[] }).days).toHaveLength(7);
    expect(empty.headers['cache-control']).toContain('public');

    await http().post('/api/v1/admin/waste-schedules').set(editor).send(rule()).expect(201);
    await http().post('/api/v1/admin/waste-schedules').set(editor).send(rule({ type: 'RECYCLING' })).expect(201);
    const tomorrow = addDays(today, 1);
    const nextWeek = addDays(today, 8);
    // District-wide holiday next week, but in this neighborhood recycling moves a day later.
    await http().post('/api/v1/admin/waste-exceptions').set(editor).send({ date: nextWeek, kind: 'CANCELLED', reason: '[ÖRNEK] Bayram' }).expect(201);
    await http()
      .post('/api/v1/admin/waste-exceptions')
      .set(editor)
      .send({ neighborhoodId: hood, type: 'RECYCLING', date: nextWeek, kind: 'MOVED', movedTo: addDays(nextWeek, 1), reason: '[ÖRNEK] Bayram' })
      .expect(201);
    await http().post('/api/v1/admin/waste-exceptions').set(editor).send({ date: nextWeek, kind: 'CANCELLED', reason: 'tekrar' }).expect(409);

    const res = await http().get(`/api/v1/waste-collection?neighborhoodId=${hood}&from=${today}&to=${addDays(today, 10)}`).expect(200);
    const flat = (res.body as { days: { date: string; items: { type: string; status: string }[] }[] }).days.flatMap((d) =>
      d.items.map((i) => `${d.date} ${i.type} ${i.status}`),
    );
    expect(flat).toEqual(
      [
        `${tomorrow} HOUSEHOLD SCHEDULED`,
        `${tomorrow} RECYCLING SCHEDULED`,
        `${nextWeek} HOUSEHOLD CANCELLED`,
        `${nextWeek} RECYCLING MOVED_AWAY`,
        `${addDays(nextWeek, 1)} RECYCLING MOVED_HERE`,
      ].filter((s) => s.slice(0, 10) <= addDays(today, 10)),
    );

    const other = await http().get(`/api/v1/waste-collection?neighborhoodId=${otherHood}`).expect(200);
    expect((other.body as { configured: boolean }).configured).toBe(false);
    await http().get(`/api/v1/waste-collection?neighborhoodId=${hood}&from=${today}&to=${addDays(today, 40)}`).expect(400);
    await http().get('/api/v1/waste-collection').expect(400);
  });

  it('panel rules: source rules, roles, audited update and delete', async () => {
    const started = new Date();
    await http().post('/api/v1/admin/waste-schedules').set(await staff('STAFF')).send(rule()).expect(403);
    await http().post('/api/v1/admin/waste-schedules').set(editor).send(rule({ source: undefined })).expect(400);
    await http().post('/api/v1/admin/waste-schedules').set(editor).send(rule({ sourceCheckedOn: '2099-01-01' })).expect(400);
    await http().post('/api/v1/admin/waste-schedules').set(editor).send(rule({ weekday: 7 })).expect(400);
    await http().post('/api/v1/admin/waste-schedules').set(editor).send(rule({ activeTo: addDays(today, -60) })).expect(400);
    await http().post('/api/v1/admin/waste-exceptions').set(editor).send({ date: today, kind: 'MOVED', reason: 'yok' }).expect(400);
    await http().post('/api/v1/admin/waste-exceptions').set(editor).send({ date: today, kind: 'MOVED', movedTo: addDays(today, 30), reason: 'uzak' }).expect(400);

    const created = (await http().post('/api/v1/admin/waste-schedules').set(editor).send(rule({ sourceCheckedOn: addDays(today, -40) })).expect(201))
      .body as { id: string };
    const stale = await http().patch(`/api/v1/admin/waste-schedules/${created.id}`).set(editor).send({ weekday: 3 }).expect(400);
    expect((stale.body as { details: { fields: string[] } }).details.fields).toEqual(['sourceCheckedOn']);
    await http().patch(`/api/v1/admin/waste-schedules/${created.id}`).set(editor).send({ weekday: 3, sourceCheckedOn: today }).expect(200);
    await http().patch(`/api/v1/admin/waste-schedules/${created.id}`).set(editor).send({ note: 'Konteynerin yanına bırakın' }).expect(200);
    const list = await http().get(`/api/v1/admin/waste-schedules?neighborhoodId=${hood}`).set(editor).expect(200);
    expect(list.body).toEqual([expect.objectContaining({ weekday: 3, note: 'Konteynerin yanına bırakın', sourceCheckedOn: today })]);

    const ex = (await http().post('/api/v1/admin/waste-exceptions').set(editor).send({ date: today, kind: 'CANCELLED', reason: '[ÖRNEK] Yağış' }).expect(201))
      .body as { id: string };
    expect((await http().get('/api/v1/admin/waste-exceptions').set(editor).expect(200)).body).toHaveLength(1);
    await http().delete(`/api/v1/admin/waste-exceptions/${ex.id}`).set(editor).expect(204);
    await http().delete(`/api/v1/admin/waste-schedules/${created.id}`).set(editor).expect(204);

    const actions = (await db.prisma.auditLog.findMany({ where: { entity: { in: ['waste_schedule', 'waste_exception'] }, createdAt: { gte: started } }, orderBy: { createdAt: 'asc' } })).map(
      (a) => a.action,
    );
    expect(actions).toEqual([
      'WASTE_SCHEDULE_CREATED',
      'WASTE_SCHEDULE_UPDATED',
      'WASTE_SCHEDULE_UPDATED',
      'WASTE_EXCEPTION_CREATED',
      'WASTE_EXCEPTION_DELETED',
      'WASTE_SCHEDULE_DELETED',
    ]);
  });

  it('PATCH an exception: fix kind/day/reason, same rules as create, no clash, audited (K-116)', async () => {
    const day1 = addDays(today, 20);
    const day2 = addDays(today, 21);
    const create = (body: Record<string, unknown>) => http().post('/api/v1/admin/waste-exceptions').set(editor).send(body).expect(201);
    const ex = (await create({ neighborhoodId: hood, date: day1, kind: 'CANCELLED', reason: '[ÖRNEK] Yanlış girildi' })).body as { id: string };
    await create({ neighborhoodId: hood, date: day2, kind: 'CANCELLED', reason: '[ÖRNEK] Başka gün' });
    const patch = (body: Record<string, unknown>, h = editor) => http().patch(`/api/v1/admin/waste-exceptions/${ex.id}`).set(h).send(body);

    // Roles and unknown id.
    await patch({ reason: '[ÖRNEK] x y z' }, await staff('STAFF')).expect(403);
    await http().patch('/api/v1/admin/waste-exceptions/0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b').set(editor).send({ reason: 'abc' }).expect(404);

    // CANCELLED → MOVED needs a target day close by.
    await patch({ kind: 'MOVED' }).expect(400);
    await patch({ kind: 'MOVED', movedTo: addDays(day1, 30) }).expect(400);
    const moved = (await patch({ kind: 'MOVED', movedTo: addDays(day1, 1), reason: '[ÖRNEK] Bayram, ertesi gün' }).expect(200)).body as Record<string, unknown>;
    expect(moved).toMatchObject({ id: ex.id, kind: 'MOVED', movedTo: addDays(day1, 1), date: day1, reason: '[ÖRNEK] Bayram, ertesi gün' });

    // MOVED keeps its target when only the reason changes; back to CANCELLED drops it.
    expect((await patch({ reason: '[ÖRNEK] Yeni gerekçe' }).expect(200)).body).toMatchObject({ kind: 'MOVED', movedTo: addDays(day1, 1) });
    expect((await patch({ kind: 'CANCELLED' }).expect(200)).body).toMatchObject({ kind: 'CANCELLED', movedTo: null });

    // Moving it onto a day that already has an exception for the same scope: conflict; its own day is fine.
    expect((await patch({ date: day2 }).expect(409)).body).toMatchObject({ code: 'WASTE_EXCEPTION_EXISTS' });
    await patch({ date: day1 }).expect(200);
    await patch({ date: addDays(today, 400) }).expect(400);

    const audits = await db.prisma.auditLog.findMany({ where: { action: 'WASTE_EXCEPTION_UPDATED', entityId: ex.id }, orderBy: { createdAt: 'asc' } });
    expect(audits).toHaveLength(3); // the no-change PATCH (same day) writes nothing
    expect(audits[0].diff).toMatchObject({ before: { kind: 'CANCELLED' }, after: { kind: 'MOVED', movedTo: addDays(day1, 1) } });

    // The panel list shows the edited record.
    const list = (await http().get(`/api/v1/admin/waste-exceptions?from=${day1}&to=${day2}`).set(editor).expect(200)).body as { id: string; reason: string; kind: string }[];
    expect(list.find((x) => x.id === ex.id)).toMatchObject({ kind: 'CANCELLED', reason: '[ÖRNEK] Yeni gerekçe' });
  });
});

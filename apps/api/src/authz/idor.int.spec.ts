import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import type { Role } from '../auth/auth.types';
import { createDbTestApp, TestApp } from '../testing/app';
import { createTestDatabase, describeDb, TestDatabase } from '../testing/db';

/**
 * IDOR / authorization sweep over HTTP on real PostgreSQL (CLAUDE.md §10.2):
 * "can A see or change B's record?" for the endpoints that the module suites did not cover
 * end to end. Rule of the API: someone else's record answers 404 (ids cannot be probed),
 * a unit route of another unit answers 403 (the guard refuses before any lookup).
 *
 * See route-inventory.spec.ts for the static half (every route has a deliberate auth decision).
 */
describeDb('IDOR sweep on real PostgreSQL', () => {
  let db: TestDatabase;
  let t: TestApp;
  let jwt: JwtService;
  let seq = 0;
  let trackingSeq = 0;
  const http = () => request(t.app.getHttpServer());
  const api = (p: string) => `/api/v1${p}`;

  let unitA: string;
  let unitB: string;
  let categoryA: string;
  let categoryNone: string;

  type Auth = { userId: string; auth: Record<string, string> };

  async function citizen(): Promise<Auth> {
    seq += 1;
    const u = await db.prisma.user.create({ data: { phoneE164: `+90538${String(seq).padStart(7, '0')}`, fullName: '[ÖRNEK] Vatandaş' } });
    return { userId: u.id, auth: { Authorization: `Bearer ${jwt.sign({ sub: u.id, role: 'CITIZEN', typ: 'citizen' })}` } };
  }

  async function staff(role: Role, units: string[] = []): Promise<Auth> {
    const u = await db.prisma.user.create({
      data: { role, fullName: `[ÖRNEK] ${role}`, staffUnits: { create: units.map((unitId) => ({ unitId })) } },
    });
    return { userId: u.id, auth: { Authorization: `Bearer ${jwt.sign({ sub: u.id, role, typ: 'staff' })}` } };
  }

  async function complaint(over: { userId?: string | null; unitId?: string | null; status?: 'RECEIVED' | 'ASSIGNED' | 'RESOLVED' } = {}) {
    trackingSeq += 1;
    return db.prisma.complaint.create({
      data: {
        trackingNo: `KST-2026-${String(trackingSeq).padStart(6, '0')}`,
        userId: over.userId ?? null,
        categoryId: over.unitId === null ? categoryNone : categoryA,
        title: '[ÖRNEK] Kaldırım kırık',
        description: '[ÖRNEK] Deneme amaçlı kayıt',
        unitId: over.unitId === undefined ? unitA : over.unitId,
        status: over.status ?? 'RECEIVED',
        resolvedAt: over.status === 'RESOLVED' ? new Date() : null,
        lat: 40.2,
        lng: 29.21,
        slaDueAt: new Date(Date.now() + 72 * 3_600_000),
      },
    });
  }

  beforeAll(async () => {
    db = await createTestDatabase();
    t = await createDbTestApp(db.url);
    jwt = t.app.get(JwtService);
    unitA = (await db.prisma.unit.create({ data: { name: '[ÖRNEK] Birim A' } })).id;
    unitB = (await db.prisma.unit.create({ data: { name: '[ÖRNEK] Birim B' } })).id;
    categoryA = (await db.prisma.complaintCategory.create({ data: { slug: 'idor-a', name: '[ÖRNEK] Yol', defaultUnitId: unitA } })).id;
    categoryNone = (await db.prisma.complaintCategory.create({ data: { slug: 'idor-none', name: '[ÖRNEK] Diğer' } })).id;
  }, 90_000);

  afterAll(async () => {
    await t?.app.close();
    await db?.drop();
  });

  describe('citizen complaints: B cannot read or write A’s complaint', () => {
    it('every write endpoint answers 404 to another citizen and leaves the record untouched', async () => {
      const a = await citizen();
      const b = await citizen();
      const open = await complaint({ userId: a.userId });
      const resolved = await complaint({ userId: a.userId, status: 'RESOLVED' });

      await http().get(api(`/complaints/${open.trackingNo}`)).set(b.auth).expect(404);
      await http().post(api(`/complaints/${open.id}/comments`)).set(b.auth).send({ text: 'Başkasının kaydına yazıyorum' }).expect(404);
      await http().post(api(`/complaints/${resolved.id}/rate`)).set(b.auth).send({ score: 1 }).expect(404);
      await http().post(api(`/complaints/${resolved.id}/reopen`)).set(b.auth).send({ reason: 'Başkasının kaydını açıyorum' }).expect(404);
      await http()
        .post(api(`/complaints/${open.id}/photos`))
        .set(b.auth)
        .attach('photos', Buffer.from([0xff, 0xd8, 0xff, 0xd9]), { filename: 'a.jpg', contentType: 'image/jpeg' })
        .expect(404);

      const mine = await http().get(api('/complaints/mine')).set(b.auth).expect(200);
      expect(JSON.stringify(mine.body)).not.toContain(open.id);

      const after = await db.prisma.complaint.findUniqueOrThrow({ where: { id: resolved.id } });
      expect(after).toMatchObject({ status: 'RESOLVED', satisfactionScore: null, reopenCount: 0 });
      expect(await db.prisma.complaintEvent.count({ where: { complaintId: { in: [open.id, resolved.id] } } })).toBe(0);

      // The owner can do the same (proves the 404s above are about ownership, not input).
      await http().post(api(`/complaints/${open.id}/comments`)).set(a.auth).send({ text: 'Ek bilgi: köşede' }).expect(200);
      await http().post(api(`/complaints/${resolved.id}/rate`)).set(a.auth).send({ score: 5 }).expect(200);
    });

    it('"Ben de yaşıyorum" works on someone else’s complaint but reveals only the count', async () => {
      const a = await citizen();
      const b = await citizen();
      const c = await complaint({ userId: a.userId });
      const res = await http().post(api(`/complaints/${c.id}/support`)).set(b.auth);
      expect(res.status).toBeLessThan(300);
      expect(Object.keys(res.body as object).sort()).toEqual(['alreadySupported', 'supportCount']);
    });

    it('a staff token is not a citizen token', async () => {
      const a = await citizen();
      const c = await complaint({ userId: a.userId });
      const admin = await staff('ADMIN');
      await http().get(api(`/complaints/${c.trackingNo}`)).set(admin.auth).expect(401);
      await http().get(api('/complaints/mine')).set(admin.auth).expect(401);
    });
  });

  describe('panel complaints: unit B cannot see or act on unit A’s case', () => {
    it('every case action answers 404 across units; the inbox and reports leave it out', async () => {
      const owner = await citizen();
      const c = await complaint({ userId: owner.userId });
      const staffB = await staff('STAFF', [unitB]);
      const managerB = await staff('UNIT_MANAGER', [unitB]);
      const caseB = await complaint({ unitId: unitB });

      for (const who of [staffB, managerB]) {
        await http().get(api(`/admin/complaints/${c.id}`)).set(who.auth).expect(404);
        await http().post(api(`/admin/complaints/${c.id}/assign`)).set(who.auth).send({ unitId: unitB }).expect(404);
        await http().post(api(`/admin/complaints/${c.id}/status`)).set(who.auth).send({ to: 'TRIAGED' }).expect(404);
        await http().post(api(`/admin/complaints/${c.id}/replies`)).set(who.auth).send({ text: 'Yanıt' }).expect(404);
        await http().post(api(`/admin/complaints/${c.id}/notes`)).set(who.auth).send({ text: 'İç not' }).expect(404);
        // Manager-only actions refuse plain staff by role before any lookup (403 for every id).
        const managerOnly = who === managerB ? 404 : 403;
        await http().post(api(`/admin/complaints/${c.id}/priority`)).set(who.auth).send({ priority: 'HIGH' }).expect(managerOnly);
        await http().post(api(`/admin/complaints/${c.id}/moderation`)).set(who.auth).send({ decision: 'HIDE' }).expect(managerOnly);
        const inbox = await http().get(api('/admin/complaints')).set(who.auth).expect(200);
        expect(JSON.stringify(inbox.body)).not.toContain(c.id);
      }
      // Merging my case into theirs (or theirs into mine) must not work either.
      await http().post(api(`/admin/complaints/${caseB.id}/merge`)).set(managerB.auth).send({ intoId: c.id }).expect(404);
      await http().post(api(`/admin/complaints/${c.id}/merge`)).set(managerB.auth).send({ intoId: caseB.id }).expect(404);

      const report = await http().get(api('/admin/complaint-reports/summary')).set(managerB.auth).expect(200);
      expect(report.body).toMatchObject({ total: 1 });
      const map = await http().get(api('/admin/complaint-reports/map')).set(managerB.auth).expect(200);
      expect((map.body as { items: { id: string }[] }).items.map((i) => i.id)).toEqual([caseB.id]);
      const csv = await http().get(api('/admin/complaint-reports/export.csv')).set(managerB.auth).expect(200);
      expect(csv.text).not.toContain(c.trackingNo);
      expect(csv.text).toContain(caseB.trackingNo);

      const untouched = await db.prisma.complaint.findUniqueOrThrow({ where: { id: c.id } });
      expect(untouched).toMatchObject({ unitId: unitA, status: 'RECEIVED', priority: 'NORMAL', moderationStatus: 'CLEAN' });
      expect(await db.prisma.complaintEvent.count({ where: { complaintId: c.id } })).toBe(0);

      // Unit A's own staff can open it.
      await http().get(api(`/admin/complaints/${c.id}`)).set((await staff('STAFF', [unitA])).auth).expect(200);
    });

    it('unassigned complaints are for admins only; citizens and content editors get nothing', async () => {
      const c = await complaint({ unitId: null });
      await http().get(api(`/admin/complaints/${c.id}`)).set((await staff('UNIT_MANAGER', [unitA])).auth).expect(404);
      await http().get(api(`/admin/complaints/${c.id}`)).set((await staff('ADMIN')).auth).expect(200);
      await http().get(api(`/admin/complaints/${c.id}`)).set((await staff('CONTENT_EDITOR')).auth).expect(403);
      await http().get(api(`/admin/complaints/${c.id}`)).set((await citizen()).auth).expect(401);
    });

    it('reply templates of another unit can be neither listed nor edited', async () => {
      const tpl = await db.prisma.complaintReplyTemplate.create({ data: { title: '[ÖRNEK] A şablonu', body: 'Metin', unitId: unitA } });
      const managerB = await staff('UNIT_MANAGER', [unitB]);
      const list = await http().get(api('/admin/complaint-reply-templates')).set(managerB.auth).expect(200);
      expect(JSON.stringify(list.body)).not.toContain(tpl.id);
      await http().patch(api(`/admin/complaint-reply-templates/${tpl.id}`)).set(managerB.auth).send({ title: 'Ele geçirildi' }).expect(404);
      await http()
        .post(api('/admin/complaint-reply-templates'))
        .set(managerB.auth)
        .send({ title: '[ÖRNEK] Sızma', body: 'Metin', unitId: unitA })
        .expect(403);
      expect((await db.prisma.complaintReplyTemplate.findUniqueOrThrow({ where: { id: tpl.id } })).title).toBe('[ÖRNEK] A şablonu');
    });
  });

  describe('panel catalog and library: unit B cannot change unit A’s setup', () => {
    it('services, templates, slot generation and phone booking of another unit', async () => {
      const service = await db.prisma.service.create({ data: { unitId: unitA, name: '[ÖRNEK] Hizmet A', durationMinutes: 20 } });
      const start = new Date(Date.now() + 3 * 86_400_000);
      const slot = await db.prisma.appointmentSlot.create({
        data: { serviceId: service.id, startsAt: start, endsAt: new Date(start.getTime() + 20 * 60_000), capacity: 1 },
      });
      const managerB = await staff('UNIT_MANAGER', [unitB]);

      await http().get(api(`/admin/units/${unitA}/services`)).set(managerB.auth).expect(403);
      await http().post(api(`/admin/units/${unitA}/services`)).set(managerB.auth).send({ name: '[ÖRNEK] Sızma', durationMinutes: 20 }).expect(403);
      await http()
        .put(api(`/admin/services/${service.id}/templates`))
        .set(managerB.auth)
        .send({ templates: [] })
        .expect(404);
      await http().post(api(`/admin/services/${service.id}/slots/generate`)).set(managerB.auth).send({}).expect(404);
      await http()
        .post(api('/admin/appointments'))
        .set(managerB.auth)
        .set('Idempotency-Key', 'idor-phone-0001')
        .send({ phone: '05380000999', fullName: '[ÖRNEK] Arayan', slotId: slot.id })
        .expect(404);
      await http().patch(api(`/admin/units/${unitA}`)).set(managerB.auth).send({ name: 'Ele geçirildi' }).expect(403);

      expect(await db.prisma.appointment.count({ where: { slotId: slot.id } })).toBe(0);
      expect((await db.prisma.unit.findUniqueOrThrow({ where: { id: unitA } })).name).toBe('[ÖRNEK] Birim A');
    });

    it('library desks of another library cannot be edited', async () => {
      const desk = await db.prisma.libraryResource.create({ data: { unitId: unitA, type: 'DESK', name: '[ÖRNEK] Masa 1' } });
      const librarianB = await staff('LIBRARY_STAFF', [unitB]);
      await http().patch(api(`/admin/library/resources/${desk.id}`)).set(librarianB.auth).send({ active: false }).expect(404);
      await http().get(api(`/admin/library/units/${unitA}/resources`)).set(librarianB.auth).expect(403);
      await http().put(api(`/admin/library/units/${unitA}/rules`)).set(librarianB.auth).send({}).expect(403);
      expect((await db.prisma.libraryResource.findUniqueOrThrow({ where: { id: desk.id } })).active).toBe(true);
    });
  });

  describe('staff accounts', () => {
    it('only admins manage staff; a unit manager cannot promote anyone or read the audit log', async () => {
      const managerA = await staff('UNIT_MANAGER', [unitA]);
      const staffA = await staff('STAFF', [unitA]);
      // K-122: a manager may list only their own unit's team (narrow shape); everything else stays admin-only.
      await http().get(api('/admin/staff')).set(managerA.auth).expect(400);
      await http().get(api(`/admin/staff?unitId=${unitB}`)).set(managerA.auth).expect(404);
      await http().get(api(`/admin/staff?unitId=${unitA}`)).set(managerA.auth).expect(200);
      await http().get(api(`/admin/staff/${staffA.userId}`)).set(managerA.auth).expect(403);
      await http().patch(api(`/admin/staff/${staffA.userId}`)).set(managerA.auth).send({ role: 'ADMIN' }).expect(403);
      await http().get(api('/admin/audit-logs')).set(managerA.auth).expect(403);
      expect((await db.prisma.user.findUniqueOrThrow({ where: { id: staffA.userId } })).role).toBe('STAFF');
    });
  });
});

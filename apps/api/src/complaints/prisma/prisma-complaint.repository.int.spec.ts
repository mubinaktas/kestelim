import { PrismaService } from '../../prisma/prisma.service';
import { createTestDatabase, describeDb, TestDatabase } from '../../testing/db';
import type { NewComplaint } from '../complaint.repositories';
import { PrismaComplaintRepository, PrismaReplyTemplateRepository } from './prisma-complaint.repository';

describeDb('PrismaComplaintRepository on real PostgreSQL', () => {
  let db: TestDatabase;
  let repo: PrismaComplaintRepository;
  let userId: string;
  let categoryId: string;

  const data = (key: string): NewComplaint => ({
    userId,
    kind: 'COMPLAINT',
    categoryId,
    title: '[ÖRNEK] Başlık',
    description: '[ÖRNEK] Açıklama metni',
    unitId: null,
    neighborhoodId: null,
    lat: null,
    lng: null,
    addressText: null,
    slaDueAt: new Date('2026-12-10T09:00:00Z'),
    idempotencyKey: key,
    moderationStatus: 'CLEAN',
    moderationReasons: [],
  });
  const created = { actorId: null, type: 'CREATED' as const, payload: { author: 'CITIZEN' as const }, visibleToCitizen: true };

  beforeAll(async () => {
    db = await createTestDatabase();
    repo = new PrismaComplaintRepository(db.prisma as unknown as PrismaService);
    userId = (await db.prisma.user.create({ data: { phoneE164: '+905320000099' } })).id;
    categoryId = (await db.prisma.complaintCategory.create({ data: { slug: 'ornek', name: '[ÖRNEK] Konu' } })).id;
  }, 60_000);
  afterAll(() => db?.drop());

  it('gives 50 concurrent submissions 50 distinct, gap-free tracking numbers', async () => {
    const results = await Promise.all(Array.from({ length: 50 }, (_, i) => repo.create(data(`par-${i}-key`), 2031, created)));
    const numbers = results.map((r) => r.complaint.trackingNo).sort();
    expect(new Set(numbers).size).toBe(50);
    expect(numbers[0]).toBe('KST-2031-000001');
    expect(numbers[49]).toBe('KST-2031-000050');
  });

  it('turns concurrent retries with one Idempotency-Key into exactly one complaint', async () => {
    const results = await Promise.all(Array.from({ length: 10 }, () => repo.create(data('same-key-1'), 2032, created)));
    expect(results.filter((r) => r.created)).toHaveLength(1);
    expect(new Set(results.map((r) => r.complaint.id)).size).toBe(1);
    expect(await db.prisma.complaint.count({ where: { idempotencyKey: 'same-key-1' } })).toBe(1);
    expect(await db.prisma.complaintEvent.count({ where: { complaint: { idempotencyKey: 'same-key-1' } } })).toBe(1);
  });

  it('applies a status change only from the expected status, with its events atomically', async () => {
    const { complaint } = await repo.create(data('cas-key-1'), 2033, created);
    const event = { actorId: null, type: 'STATUS_CHANGED' as const, payload: { from: 'RECEIVED' as const, to: 'TRIAGED' as const }, visibleToCitizen: true };
    const [a, b] = await Promise.all([
      repo.updateIfStatus(complaint.id, 'RECEIVED', { status: 'TRIAGED' }, [event]),
      repo.updateIfStatus(complaint.id, 'RECEIVED', { status: 'REJECTED' }, [event]),
    ]);
    expect([a, b].filter(Boolean)).toHaveLength(1);
    expect(await repo.listEvents(complaint.id, { citizenVisibleOnly: true })).toHaveLength(2);
  });

  it('enforces the score range and tracking-number format in the database', async () => {
    const { complaint } = await repo.create(data('check-key-1'), 2034, created);
    await expect(db.prisma.complaint.update({ where: { id: complaint.id }, data: { satisfactionScore: 6 } })).rejects.toThrow();
    await expect(db.prisma.complaint.update({ where: { id: complaint.id }, data: { trackingNo: 'X-1' } })).rejects.toThrow();
  });

  it('keeps internal events out of the citizen view', async () => {
    const { complaint } = await repo.create(data('internal-key-1'), 2035, created);
    await repo.addEvent(complaint.id, { actorId: null, type: 'COMMENT', payload: { text: 'iç not' }, visibleToCitizen: false });
    expect(await repo.listEvents(complaint.id, { citizenVisibleOnly: true })).toHaveLength(1);
    expect(await repo.listEvents(complaint.id, { citizenVisibleOnly: false })).toHaveLength(2);
  });

  it('counts concurrent supports exactly once per citizen', async () => {
    const { complaint } = await repo.create({ ...data('support-key-1'), lat: 40.2, lng: 29.21 }, 2036, created);
    const users = await Promise.all(
      Array.from({ length: 8 }, (_, i) => db.prisma.user.create({ data: { phoneE164: `+9053200001${String(i).padStart(2, '0')}` } })),
    );
    const results = await Promise.all([
      ...users.map((u) => repo.addSupport(complaint.id, u.id)),
      ...users.map((u) => repo.addSupport(complaint.id, u.id)),
    ]);
    expect(results.filter((r) => r !== null)).toHaveLength(8);
    expect((await repo.findById(complaint.id))?.supportCount).toBe(8);
    expect((await repo.supportedBy(users[0].id, [complaint.id])).has(complaint.id)).toBe(true);

    const nearby = await repo.findNearby({
      categoryId,
      minLat: 40.19,
      maxLat: 40.21,
      minLng: 29.2,
      maxLng: 29.22,
      createdSince: new Date('2000-01-01T00:00:00Z'),
      statuses: ['RECEIVED'],
    });
    expect(nearby.map((n) => n.id)).toEqual([complaint.id]);
  });

  it('scopes the staff inbox by unit, moderation, SLA and search', async () => {
    const unitA = await db.prisma.unit.create({ data: { name: '[ÖRNEK] Inbox A' } });
    const unitB = await db.prisma.unit.create({ data: { name: '[ÖRNEK] Inbox B' } });
    const cat = await db.prisma.complaintCategory.create({ data: { slug: 'inbox', name: '[ÖRNEK] Inbox' } });
    const make = async (key: string, over: Partial<NewComplaint>) =>
      (await repo.create({ ...data(key), categoryId: cat.id, ...over }, 2040, created)).complaint;
    const a = await make('inbox-a', { unitId: unitA.id, title: '[ÖRNEK] Kırık bank', slaDueAt: new Date('2026-12-01T00:00:00Z') });
    const b = await make('inbox-b', { unitId: unitB.id });
    const none = await make('inbox-none', { unitId: null });
    const flagged = await make('inbox-flag', { unitId: unitA.id, moderationStatus: 'FLAGGED', moderationReasons: ['PROFANITY'] });
    const page = { skip: 0, take: 50 };
    const ids = async (f: Partial<Parameters<typeof repo.listForStaff>[0]>) =>
      (
        await repo.listForStaff(
          { unitIds: [unitA.id], includeUnassigned: false, moderation: 'VISIBLE', categoryId: cat.id, ...f },
          page,
        )
      ).items.map((c) => c.id);

    expect(await ids({})).toEqual([a.id]);
    expect(await ids({ unitIds: [] })).toEqual([]);
    expect((await ids({ unitIds: null, includeUnassigned: true })).sort()).toEqual([a.id, b.id, none.id].sort());
    expect(await ids({ moderation: 'FLAGGED' })).toEqual([flagged.id]);
    expect(await ids({ slaBreachedAt: new Date('2026-12-05T00:00:00Z') })).toEqual([a.id]);
    expect(await ids({ q: 'kırık' })).toEqual([a.id]);
    expect(await ids({ q: a.trackingNo.toLowerCase() })).toEqual([a.id]);

    // Finished work never pushes open work off the first page, and the pages join without a gap (K-267).
    const unitC = await db.prisma.unit.create({ data: { name: '[ÖRNEK] Inbox C' } });
    const late = await make('inbox-late', { unitId: unitC.id, slaDueAt: new Date('2026-12-20T00:00:00Z') });
    const soon = await make('inbox-soon', { unitId: unitC.id, slaDueAt: new Date('2026-12-10T00:00:00Z') });
    const old = await make('inbox-old', { unitId: unitC.id, slaDueAt: new Date('2024-01-01T00:00:00Z') });
    const older = await make('inbox-older', { unitId: unitC.id, slaDueAt: new Date('2023-01-01T00:00:00Z') });
    for (const [c, day] of [[old, '2024-01-01'], [older, '2023-01-01']] as const) await db.prisma.complaint.update({ where: { id: c.id }, data: { status: 'CLOSED', createdAt: new Date(`${day}T00:00:00Z`) } });
    const inC = { unitIds: [unitC.id], includeUnassigned: false, moderation: 'VISIBLE' as const, categoryId: cat.id };
    const pages = await Promise.all([0, 1, 2, 3, 4].map((skip) => repo.listForStaff(inC, { skip, take: 1 })));
    expect(pages.map((p) => p.items.map((c) => c.id))).toEqual([[soon.id], [late.id], [old.id], [older.id], []]);
    expect(pages.map((p) => p.total)).toEqual([4, 4, 4, 4, 4]);
    expect((await repo.listForStaff(inC, { skip: 1, take: 2 })).items.map((c) => c.id)).toEqual([late.id, old.id]);

    const staffUser = await db.prisma.user.create({ data: { phoneE164: '+905320000761', role: 'STAFF' } });
    await db.prisma.staffMember.create({ data: { userId: staffUser.id, unitId: unitA.id } });
    expect(await repo.isStaffOfUnit(staffUser.id, unitA.id)).toBe(true);
    expect(await repo.isStaffOfUnit(staffUser.id, unitB.id)).toBe(false);
    expect(await repo.citizenContact(userId)).toEqual({ fullName: null, phoneE164: '+905320000099' });
  });

  it('escalates once under concurrent sweeps and finds overdue / long-resolved complaints', async () => {
    const { complaint } = await repo.create({ ...data('sla-key-1'), slaDueAt: new Date('2026-01-01T00:00:00Z') }, 2041, created);
    const overdue = await repo.findOverdue(0, new Date('2026-01-02T00:00:00Z'), 500);
    expect(overdue.map((c) => c.id)).toContain(complaint.id);
    const ev = { actorId: null, type: 'ESCALATED' as const, payload: { level: 1 }, visibleToCitizen: false };
    const results = await Promise.all(Array.from({ length: 5 }, () => repo.escalate(complaint.id, 0, 1, ev)));
    expect(results.filter(Boolean)).toHaveLength(1);
    expect(await db.prisma.complaintEvent.count({ where: { complaintId: complaint.id, type: 'ESCALATED' } })).toBe(1);

    await repo.updateIfStatus(complaint.id, 'RECEIVED', { status: 'RESOLVED', resolvedAt: new Date('2026-01-03T00:00:00Z') }, []);
    expect((await repo.findResolvedBefore(new Date('2026-01-04T00:00:00Z'), 10)).map((c) => c.id)).toContain(complaint.id);
    expect((await repo.findResolvedBefore(new Date('2026-01-02T00:00:00Z'), 10)).map((c) => c.id)).not.toContain(complaint.id);
  });

  it('stores reply templates scoped by unit and category', async () => {
    const templates = new PrismaReplyTemplateRepository(db.prisma as unknown as PrismaService);
    const unit = await db.prisma.unit.create({ data: { name: '[ÖRNEK] Şablon birimi' } });
    const shared = await templates.create({ title: '[ÖRNEK] Ortak', body: '[ÖRNEK] metin', unitId: null, categoryId: null });
    const own = await templates.create({ title: '[ÖRNEK] Birim', body: '[ÖRNEK] metin', unitId: unit.id, categoryId });
    expect((await templates.list([unit.id])).map((t) => t.id).sort()).toEqual([shared.id, own.id].sort());
    expect((await templates.list([])).map((t) => t.id)).toEqual([shared.id]);
    await templates.update(own.id, { active: false });
    expect((await templates.list(null)).map((t) => t.id)).toEqual([shared.id]);
  });

  it('stores media rows with their timeline event in one transaction', async () => {
    const { complaint } = await repo.create(data('media-key-1'), 2042, created);
    const media = await repo.addMedia(
      { complaintId: complaint.id, kind: 'CITIZEN', fileKey: 'complaints/x/1.jpg', mime: 'image/jpeg', size: 10, width: 16, height: 12, uploadedBy: userId },
      { actorId: userId, type: 'MEDIA_ADDED', payload: { author: 'CITIZEN', count: 1 }, visibleToCitizen: true },
    );
    expect(media).toMatchObject({ scanStatus: 'PENDING', kind: 'CITIZEN', width: 16 });
    expect(await repo.countMedia(complaint.id, 'CITIZEN')).toBe(1);
    expect(await repo.countMedia(complaint.id, 'AFTER')).toBe(0);
    expect((await repo.listMedia(complaint.id)).map((m) => m.id)).toEqual([media.id]);
    expect((await repo.listEvents(complaint.id, { citizenVisibleOnly: true })).map((e) => e.type)).toEqual(['CREATED', 'MEDIA_ADDED']);
  });

  it('returns report rows in the window and resolves names', async () => {
    const unit = await db.prisma.unit.create({ data: { name: '[ÖRNEK] Rapor birimi' } });
    const hood = await db.prisma.neighborhood.create({ data: { name: '[ÖRNEK] Rapor Mahallesi' } });
    const inWindow = (
      await repo.create({ ...data('report-key-1'), unitId: unit.id, neighborhoodId: hood.id }, 2043, created)
    ).complaint;
    const rows = await repo.reportRows(
      { unitIds: [unit.id], includeUnassigned: false, createdFrom: new Date(Date.now() - 60_000), createdTo: new Date(Date.now() + 60_000) },
      100,
    );
    expect(rows.map((r) => r.trackingNo)).toEqual([inWindow.trackingNo]);
    expect(Object.keys(rows[0])).not.toEqual(expect.arrayContaining(['title', 'description', 'userId']));
    const names = await repo.lookupNames({ categoryIds: [categoryId], unitIds: [unit.id], neighborhoodIds: [hood.id] });
    expect(names.units.get(unit.id)).toBe('[ÖRNEK] Rapor birimi');
    expect(names.neighborhoods.get(hood.id)).toBe('[ÖRNEK] Rapor Mahallesi');
    expect(names.categories.get(categoryId)).toBe('[ÖRNEK] Konu');
  });

  it('keeps staff-entered complaints idempotent per operator and links app accounts by phone', async () => {
    const operator = await db.prisma.user.create({ data: { phoneE164: '+905320000888', role: 'STAFF' } });
    const entry = { ...data('op-key-1'), userId: null, channel: 'PHONE' as const, enteredById: operator.id, contactPhone: '02240000000' };
    const results = await Promise.all(Array.from({ length: 4 }, () => repo.create(entry, 2044, created)));
    expect(results.filter((r) => r.created)).toHaveLength(1);
    expect(results[0].complaint).toMatchObject({ channel: 'PHONE', enteredById: operator.id, contactPhone: '02240000000', userId: null });
    expect(await repo.findActiveUserIdByPhone('+905320000099')).toBe(userId);
    expect(await repo.findActiveUserIdByPhone('+905329999999')).toBeNull();
  });

  it('staffNames: panel accounts only (timeline "who did this", K-122)', async () => {
    const staff = await db.prisma.user.create({ data: { phoneE164: '+905320000771', role: 'STAFF', fullName: '[ÖRNEK] Personel' } });
    const noName = await db.prisma.user.create({ data: { phoneE164: '+905320000772', role: 'UNIT_MANAGER' } });
    const names = await repo.staffNames([staff.id, noName.id, userId, '00000000-0000-7000-8000-000000000000']);
    expect([...names.entries()].sort()).toEqual([[noName.id, null], [staff.id, '[ÖRNEK] Personel']].sort());
    expect((await repo.staffNames([])).size).toBe(0);
  });
});

import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import type { Role } from '../auth/auth.types';
import { RetentionService } from '../account/retention.service';
import { createDbTestApp, TestApp } from '../testing/app';
import { createTestDatabase, describeDb, TestDatabase } from '../testing/db';
import { MAX_REPORTS_PER_DAY, REPORTS_TO_HOLD } from './lost-found-rules';

jest.setTimeout(30_000);

describeDb('Lost & found "bildir" on real PostgreSQL (K-126)', () => {
  let db: TestDatabase;
  let t: TestApp;
  let editor: Record<string, string>;
  let officer: Record<string, string>;
  const http = () => request(t.app.getHttpServer());
  let seq = 0;

  async function staff(role: Role) {
    const u = await db.prisma.user.create({ data: { role, fullName: `[ÖRNEK] ${role}` } });
    return { Authorization: `Bearer ${t.app.get(JwtService).sign({ sub: u.id, role, typ: 'staff' })}` };
  }
  async function citizen() {
    seq += 1;
    const u = await db.prisma.user.create({ data: { phoneE164: `+90537${String(seq).padStart(7, '0')}`, fullName: `[ÖRNEK] B${seq}` } });
    return { id: u.id, h: { Authorization: `Bearer ${t.app.get(JwtService).sign({ sub: u.id, role: 'CITIZEN', typ: 'citizen' })}` } };
  }
  /** A published post straight in the DB (the create flow has its own suite). */
  async function published(ownerId: string): Promise<string> {
    const now = new Date();
    const p = await db.prisma.lostFoundPost.create({
      data: {
        userId: ownerId,
        kind: 'FOUND',
        category: 'KEYS',
        title: '[ÖRNEK] Anahtarlık',
        description: '[ÖRNEK] Parkta anahtarlık bulundu.',
        eventDate: new Date(now.toISOString().slice(0, 10)),
        status: 'PUBLISHED',
        publishedAt: now,
        expiresAt: new Date(now.getTime() + 30 * 86_400_000),
      },
    });
    return p.id;
  }
  const report = (h: Record<string, string>, id: string, body: Record<string, unknown> = { reason: 'SCAM' }) =>
    http().post(`/api/v1/lost-found/${id}/report`).set(h).send(body);
  const row = (id: string) => db.prisma.lostFoundPost.findUniqueOrThrow({ where: { id } });

  beforeAll(async () => {
    db = await createTestDatabase();
    t = await createDbTestApp(db.url);
    editor = await staff('CONTENT_EDITOR');
    officer = await staff('STAFF');
  }, 90_000);

  afterAll(async () => {
    await t?.app.close();
    await db?.drop();
  });

  it('one report per citizen and post; own post, unknown post, guests and bad input are refused', async () => {
    const owner = await citizen();
    const a = await citizen();
    const id = await published(owner.id);

    expect((await report(a.h, id, { reason: 'SCAM', note: 'Para istiyor' }).expect(200)).body).toEqual({ received: true });
    await report(a.h, id, { reason: 'SPAM' }).expect(200); // repeat: same answer, not counted twice
    expect((await row(id)).openReportCount).toBe(1);

    expect(((await report(owner.h, id).expect(409)).body as { code: string }).code).toBe('LOST_FOUND_OWN_POST');
    await http().post(`/api/v1/lost-found/${id}/report`).send({ reason: 'SCAM' }).expect(401);
    await report(officer, id).expect(401); // staff token is not a citizen
    await report(a.h, '00000000-0000-4000-8000-000000000999').expect(404);
    await report(a.h, id, { reason: 'NOPE' }).expect(400);
    await report(a.h, id, { reason: 'OTHER', note: 'x'.repeat(301) }).expect(400);
  });

  it(`the ${REPORTS_TO_HOLD}th distinct report holds the post; staff see why, never who; approving restores it`, async () => {
    const owner = await citizen();
    const id = await published(owner.id);
    for (let i = 0; i < REPORTS_TO_HOLD; i++) await report((await citizen()).h, id, { reason: 'OFFENSIVE' }).expect(200);

    expect(await row(id)).toMatchObject({ status: 'PENDING_REVIEW', openReportCount: REPORTS_TO_HOLD });
    expect((await row(id)).moderationReasons).toContain('REPORTED');
    await http().get(`/api/v1/lost-found/${id}`).expect(404);
    const listed = (await http().get('/api/v1/lost-found?limit=50').expect(200)).body as { items: { id: string }[] };
    expect(listed.items.map((p) => p.id)).not.toContain(id);
    // A held post still takes reports (counted, no second hold); a closed one does not.
    await report((await citizen()).h, id).expect(200);
    expect((await row(id)).openReportCount).toBe(REPORTS_TO_HOLD + 1);

    const queue = (await http().get('/api/v1/admin/lost-found?reported=true').set(editor).expect(200)).body as {
      items: { id: string; openReportCount: number; reports: Record<string, unknown>[] }[];
    };
    const mine = queue.items.find((p) => p.id === id)!;
    expect(mine.openReportCount).toBe(REPORTS_TO_HOLD + 1);
    expect(mine.reports).toHaveLength(REPORTS_TO_HOLD + 1);
    expect(Object.keys(mine.reports[0]).sort()).toEqual(['createdAt', 'note', 'reason', 'reviewedAt']);
    await http().get('/api/v1/admin/lost-found?reported=true').set(officer).expect(403);

    await http().post(`/api/v1/admin/lost-found/${id}/approve`).set(editor).expect(200);
    expect(await row(id)).toMatchObject({ status: 'PUBLISHED', openReportCount: 0 });
    expect(await db.prisma.lostFoundReport.count({ where: { postId: id, reviewedAt: null } })).toBe(0);
    // Earlier reporters cannot re-trigger the hold; new reporters start a new count.
    await report((await citizen()).h, id).expect(200);
    expect(await row(id)).toMatchObject({ status: 'PUBLISHED', openReportCount: 1 });
  });

  it('concurrent reports and double taps count each citizen once and hold the post once', async () => {
    const owner = await citizen();
    const id = await published(owner.id);
    const people = await Promise.all(Array.from({ length: 6 }, () => citizen()));
    const res = await Promise.all(people.flatMap((p) => [report(p.h, id), report(p.h, id)]));
    expect(res.map((r) => r.status)).toEqual(res.map(() => 200));
    expect(await db.prisma.lostFoundReport.count({ where: { postId: id } })).toBe(6);
    expect(await row(id)).toMatchObject({ status: 'PENDING_REVIEW', openReportCount: 6 });
    expect((await row(id)).moderationReasons.filter((r) => r === 'REPORTED')).toHaveLength(1);
  });

  it(`a citizen may file at most ${MAX_REPORTS_PER_DAY} reports in 24 hours`, async () => {
    const owner = await citizen();
    const a = await citizen();
    const ids = await Promise.all(Array.from({ length: MAX_REPORTS_PER_DAY + 1 }, () => published(owner.id)));
    for (const id of ids.slice(0, MAX_REPORTS_PER_DAY)) await report(a.h, id).expect(200);
    expect(((await report(a.h, ids[MAX_REPORTS_PER_DAY]).expect(429)).body as { code: string }).code).toBe('LOST_FOUND_REPORT_LIMIT');
  });

  it('dismissing keeps a published post and closes its open reports; removing closes them too', async () => {
    const owner = await citizen();
    const keep = await published(owner.id);
    const drop = await published(owner.id);
    await report((await citizen()).h, keep).expect(200);
    await report((await citizen()).h, drop).expect(200);

    await http().post(`/api/v1/admin/lost-found/${keep}/dismiss-reports`).set(officer).expect(403);
    const kept = (await http().post(`/api/v1/admin/lost-found/${keep}/dismiss-reports`).set(editor).expect(200)).body as {
      status: string;
      openReportCount: number;
      reports: { reviewedAt: string | null }[];
    };
    expect(kept).toMatchObject({ status: 'PUBLISHED', openReportCount: 0 });
    expect(kept.reports.every((r) => r.reviewedAt !== null)).toBe(true);
    expect(await db.prisma.auditLog.count({ where: { action: 'LOST_FOUND_REPORTS_DISMISSED', entityId: keep } })).toBe(1);

    await http().post(`/api/v1/admin/lost-found/${drop}/remove`).set(editor).send({ note: 'dolandırıcılık' }).expect(200);
    expect(await db.prisma.lostFoundReport.count({ where: { postId: drop, reviewedAt: null } })).toBe(0);
    await report((await citizen()).h, drop).expect(404); // closed
    expect(((await http().post(`/api/v1/admin/lost-found/${drop}/dismiss-reports`).set(editor).expect(409)).body as { code: string }).code).toBe('LOST_FOUND_NOT_PUBLISHED');
    await http().post('/api/v1/admin/lost-found/00000000-0000-4000-8000-000000000999/dismiss-reports').set(editor).expect(404);
  });

  it('KVKK: my reports are in my export; anonymization keeps the count but drops me and my note', async () => {
    const owner = await citizen();
    const a = await citizen();
    const id = await published(owner.id);
    await report(a.h, id, { reason: 'PERSONAL_DATA', note: 'Kimlik numarası yazılmış' }).expect(200);
    const exported = (await http().get('/api/v1/me/export').set(a.h).expect(200)).body as { lostFoundReports: unknown[] };
    expect(exported.lostFoundReports).toEqual([expect.objectContaining({ postId: id, reason: 'PERSONAL_DATA', note: 'Kimlik numarası yazılmış' })]);

    await http().delete('/api/v1/me').set(a.h).expect(204);
    await db.prisma.user.update({ where: { id: a.id }, data: { deletedAt: new Date(Date.now() - 31 * 86_400_000) } });
    await t.app.get(RetentionService).run();
    const left = await db.prisma.lostFoundReport.findMany({ where: { postId: id } });
    expect(left).toEqual([expect.objectContaining({ userId: null, note: null, reason: 'PERSONAL_DATA' })]);
    expect((await row(id)).openReportCount).toBe(1);
  });
});

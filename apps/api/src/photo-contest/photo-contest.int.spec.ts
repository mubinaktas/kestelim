import { JwtService } from '@nestjs/jwt';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import request from 'supertest';
import type { Role } from '../auth/auth.types';
import { RetentionService } from '../account/retention.service';
import { ContentCacheInvalidator, RecordingContentCacheInvalidator } from '../content-admin/content-cache';
import { InMemoryObjectStorage, ObjectStorage } from '../storage/object-storage';
import { createDbTestApp, TestApp } from '../testing/app';
import { createTestDatabase, describeDb, TestDatabase } from '../testing/db';
import { PhotoContestService } from './photo-contest.service';

const DAY = 86_400_000;
const FIXTURES = path.resolve(__dirname, '../complaints/media/fixtures');
const iso = (ms: number) => new Date(Date.now() + ms).toISOString();

interface Contest {
  id: string;
  phase: string;
}
interface Entry {
  id: string;
  status: string;
  photo: unknown;
}

// Several requests per test; leave room when the whole suite runs in parallel.
jest.setTimeout(30_000);

describeDb('Photo contest on real PostgreSQL (rights, moderation, one vote, results)', () => {
  let db: TestDatabase;
  let t: TestApp;
  let editor: Record<string, string>;
  let officer: Record<string, string>;
  const storage = new InMemoryObjectStorage();
  const cache = new RecordingContentCacheInvalidator();
  const http = () => request(t.app.getHttpServer());
  let seq = 0;
  let key = 0;

  async function staff(role: Role) {
    const u = await db.prisma.user.create({ data: { role, fullName: `[ÖRNEK] ${role}` } });
    return { Authorization: `Bearer ${t.app.get(JwtService).sign({ sub: u.id, role, typ: 'staff' })}` };
  }
  async function citizen() {
    seq += 1;
    const u = await db.prisma.user.create({ data: { phoneE164: `+90539${String(seq).padStart(7, '0')}`, fullName: `[ÖRNEK] V${seq}` } });
    return { id: u.id, h: { Authorization: `Bearer ${t.app.get(JwtService).sign({ sub: u.id, role: 'CITIZEN', typ: 'citizen' })}` } };
  }
  const times = (over: Record<string, string> = {}) => ({
    submissionsOpenAt: iso(-DAY),
    submissionsCloseAt: iso(10 * DAY),
    votingOpensAt: iso(11 * DAY),
    votingClosesAt: iso(20 * DAY),
    ...over,
  });
  const body = (over: Record<string, unknown> = {}) => ({
    title: '[ÖRNEK] Hemşehri Objektifi',
    description: '[ÖRNEK] Kestel’in en güzel karesi.',
    ...times(),
    ...over,
  });
  async function published(over: Record<string, unknown> = {}): Promise<Contest> {
    const c = (await http().post('/api/v1/admin/photo-contests').set(editor).send(body(over)).expect(201)).body as Contest;
    await http().post(`/api/v1/admin/photo-contests/${c.id}/publish`).set(editor).expect(200);
    return c;
  }
  /** Moves a published contest to the given phase by rewriting its dates. */
  async function moveTo(id: string, phase: 'SUBMISSIONS' | 'JUDGING' | 'VOTING' | 'COUNTING' | 'RESULTS') {
    if (phase === 'RESULTS') {
      await moveTo(id, 'COUNTING');
      await db.prisma.photoContest.update({ where: { id }, data: { resultsPublishedAt: new Date() } });
      return;
    }
    const at = {
      SUBMISSIONS: times(),
      JUDGING: times({ submissionsOpenAt: iso(-10 * DAY), submissionsCloseAt: iso(-2 * DAY), votingOpensAt: iso(DAY) }),
      VOTING: times({ submissionsOpenAt: iso(-10 * DAY), submissionsCloseAt: iso(-3 * DAY), votingOpensAt: iso(-2 * DAY), votingClosesAt: iso(5 * DAY) }),
      COUNTING: times({ submissionsOpenAt: iso(-10 * DAY), submissionsCloseAt: iso(-5 * DAY), votingOpensAt: iso(-4 * DAY), votingClosesAt: iso(-DAY) }),
    }[phase];
    await db.prisma.photoContest.update({
      where: { id },
      data: {
        submissionsOpenAt: new Date(at.submissionsOpenAt),
        submissionsCloseAt: new Date(at.submissionsCloseAt),
        votingOpensAt: new Date(at.votingOpensAt),
        votingClosesAt: new Date(at.votingClosesAt),
      },
    });
  }
  const submit = (h: Record<string, string>, contestId: string, over: Record<string, string> = {}, k?: string, file = 'with-gps.jpg') => {
    key += 1;
    return http()
      .post(`/api/v1/photo-contests/${contestId}/entries`)
      .set(h)
      .set('Idempotency-Key', k ?? `entry-key-${String(key).padStart(6, '0')}`)
      .field('title', over.title ?? '[ÖRNEK] Göletin sabahı')
      .field('photographerName', over.photographerName ?? '[ÖRNEK] Ayşe K.')
      .field('rightsConsent', over.rightsConsent ?? 'true')
      .field('galleryConsent', over.galleryConsent ?? 'false')
      .attach('photo', readFileSync(path.join(FIXTURES, file)), { filename: file, contentType: file.endsWith('webp') ? 'image/webp' : 'image/jpeg' });
  };
  const approve = (id: string) => http().post(`/api/v1/admin/photo-contests/entries/${id}/approve`).set(editor);

  beforeAll(async () => {
    db = await createTestDatabase();
    t = await createDbTestApp(db.url, {}, [
      [ObjectStorage, storage],
      [ContentCacheInvalidator, cache],
    ]);
    editor = await staff('CONTENT_EDITOR');
    officer = await staff('STAFF');
  }, 90_000);

  afterAll(async () => {
    await t?.app.close();
    await db?.drop();
  });

  it('drafts are hidden, dates must be ordered, only content roles manage contests', async () => {
    await http().post('/api/v1/admin/photo-contests').send(body()).expect(401);
    await http().post('/api/v1/admin/photo-contests').set(officer).send(body()).expect(403);
    await http().post('/api/v1/admin/photo-contests').set(editor).send(body({ votingOpensAt: iso(5 * DAY) })).expect(400); // before submissions close
    const draft = (await http().post('/api/v1/admin/photo-contests').set(editor).send(body()).expect(201)).body as Contest;
    expect(draft.phase).toBe('DRAFT');
    await http().get(`/api/v1/photo-contests/${draft.id}`).expect(404);
    await http().patch(`/api/v1/admin/photo-contests/${draft.id}`).set(editor).send({ title: '[ÖRNEK] Yeni ad', votingClosesAt: iso(30 * DAY) }).expect(200);
    await http().post(`/api/v1/admin/photo-contests/${draft.id}/publish`).set(editor).expect(200);
    expect(((await http().get(`/api/v1/photo-contests/${draft.id}`).expect(200)).body as Contest).phase).toBe('SUBMISSIONS');
    // Published: dates are fixed, text may change, no delete.
    await http().patch(`/api/v1/admin/photo-contests/${draft.id}`).set(editor).send({ votingClosesAt: iso(40 * DAY) }).expect(409);
    await http().patch(`/api/v1/admin/photo-contests/${draft.id}`).set(editor).send({ description: '[ÖRNEK] Güncel açıklama' }).expect(200);
    await http().delete(`/api/v1/admin/photo-contests/${draft.id}`).set(editor).expect(409);
    const unpublished = (await http().post('/api/v1/admin/photo-contests').set(editor).send(body()).expect(201)).body as Contest;
    await http().delete(`/api/v1/admin/photo-contests/${unpublished.id}`).set(editor).expect(204);
    await http().get(`/api/v1/admin/photo-contests/${unpublished.id}`).set(editor).expect(404);
  });

  it('submission: key, rights consent, photo required; metadata stripped; limit; window; idempotent', async () => {
    const c = await published({ maxEntriesPerUser: 2 });
    const a = await citizen();
    await http().post(`/api/v1/photo-contests/${c.id}/entries`).send({}).expect(401);
    await http().post(`/api/v1/photo-contests/${c.id}/entries`).set(a.h).field('title', 'x').expect(400); // no key
    await submit(a.h, c.id, { rightsConsent: 'false' }).expect(400);
    await http().post(`/api/v1/photo-contests/${c.id}/entries`).set(a.h).set('Idempotency-Key', 'no-photo-0001').field('title', '[ÖRNEK] Foto').field('photographerName', 'Ayşe').field('rightsConsent', 'true').expect(400);
    await submit(a.h, c.id, {}, undefined, 'plain.gif').expect(415);

    const first = await submit(a.h, c.id, {}, 'same-key-000001').expect(201);
    const e = first.body as Entry;
    expect(e.status).toBe('PENDING_REVIEW');
    const stored = [...storage.objects.entries()].filter(([k]) => k.startsWith(`contest/${e.id}/`));
    expect(stored).toHaveLength(1);
    expect(stored[0][1].body.includes('ORNEK-KAMERA')).toBe(false);
    expect(((await submit(a.h, c.id, {}, 'same-key-000001').expect(200)).body as Entry).id).toBe(e.id);
    expect(await db.prisma.photoContestEntry.count({ where: { userId: a.id } })).toBe(1);

    await submit(a.h, c.id).expect(201);
    expect((await submit(a.h, c.id).expect(409)).body).toMatchObject({ code: 'CONTEST_ENTRY_LIMIT' });

    // Taking one back frees the place and deletes the photo.
    await http().post(`/api/v1/photo-contest-entries/${e.id}/withdraw`).set(a.h).expect(200);
    expect([...storage.objects.keys()].filter((k) => k.startsWith(`contest/${e.id}/`))).toEqual([]);
    await submit(a.h, c.id).expect(201);

    await moveTo(c.id, 'JUDGING');
    expect((await submit(a.h, c.id).expect(409)).body).toMatchObject({ code: 'CONTEST_PHASE' });
  });

  it('moderation: pending entries are invisible; reject needs a reason and removes the photo; IDOR on withdraw', async () => {
    const c = await published();
    const a = await citizen();
    const b = await citizen();
    const e = (await submit(a.h, c.id).expect(201)).body as Entry;
    await moveTo(c.id, 'VOTING');
    expect(((await http().get(`/api/v1/photo-contests/${c.id}/entries`).expect(200)).body as { total: number }).total).toBe(0);

    await http().post(`/api/v1/photo-contest-entries/${e.id}/withdraw`).set(b.h).expect(404); // not yours
    await http().post(`/api/v1/admin/photo-contests/entries/${e.id}/approve`).set(officer).expect(403);
    await http().post(`/api/v1/admin/photo-contests/entries/${e.id}/reject`).set(editor).send({}).expect(400);
    await http().post(`/api/v1/admin/photo-contests/entries/${e.id}/reject`).set(editor).send({ reason: 'Fotoğraf kime ait belli değil' }).expect(200);
    expect([...storage.objects.keys()].filter((k) => k.startsWith(`contest/${e.id}/`))).toEqual([]);
    const mine = (await http().get('/api/v1/me/photo-contest-entries').set(a.h).expect(200)).body as { id: string; status: string; rejectionReason: string }[];
    expect(mine.find((m) => m.id === e.id)).toMatchObject({ status: 'REJECTED', rejectionReason: 'Fotoğraf kime ait belli değil' });
    await approve(e.id).expect(409);
    const audit = await db.prisma.auditLog.findMany({ where: { entity: 'photo_contest_entry', entityId: e.id } });
    expect(audit.map((x) => x.action)).toEqual(['PHOTO_CONTEST_ENTRY_REJECTED']);
  });

  it('voting: only approved photos, one vote per account (also in parallel), never your own; counts hidden; results after publish', async () => {
    const c = await published();
    const [a, b, v1, v2, v3] = [await citizen(), await citizen(), await citizen(), await citizen(), await citizen()];
    const ea = (await submit(a.h, c.id).expect(201)).body as Entry;
    const eb = (await submit(b.h, c.id).expect(201)).body as Entry;
    const pending = (await submit(b.h, c.id).expect(201)).body as Entry;
    await approve(ea.id).expect(200);
    await approve(eb.id).expect(200);
    await http().post(`/api/v1/photo-contests/${c.id}/vote`).set(v1.h).send({ entryId: ea.id }).expect(409); // not voting yet

    await moveTo(c.id, 'VOTING');
    const list = (await http().get(`/api/v1/photo-contests/${c.id}/entries`).expect(200)).body as { items: { id: string; photo: { url: string | null } | null }[]; total: number };
    expect(list.total).toBe(2);
    expect(list.items.map((i) => i.id).sort()).toEqual([ea.id, eb.id].sort());
    expect(list.items[0].photo?.url).toBeTruthy();
    expect(JSON.stringify(list)).not.toMatch(/votes|rank/);
    await http().get(`/api/v1/photo-contests/${c.id}/results`).expect(409);

    await http().post(`/api/v1/photo-contests/${c.id}/vote`).send({ entryId: ea.id }).expect(401);
    expect((await http().post(`/api/v1/photo-contests/${c.id}/vote`).set(a.h).send({ entryId: ea.id }).expect(403)).body).toMatchObject({ code: 'CONTEST_OWN_ENTRY' });
    await http().post(`/api/v1/photo-contests/${c.id}/vote`).set(v1.h).send({ entryId: pending.id }).expect(404);
    await http().post(`/api/v1/photo-contests/${c.id}/vote`).set(v1.h).send({ entryId: 'not-a-uuid' }).expect(400);

    const parallel = await Promise.all([
      http().post(`/api/v1/photo-contests/${c.id}/vote`).set(v1.h).send({ entryId: ea.id }),
      http().post(`/api/v1/photo-contests/${c.id}/vote`).set(v1.h).send({ entryId: eb.id }),
      http().post(`/api/v1/photo-contests/${c.id}/vote`).set(v1.h).send({ entryId: ea.id }),
    ]);
    expect(parallel.map((r) => r.status).sort()).toEqual([201, 409, 409]);
    expect(await db.prisma.photoContestVote.count({ where: { contestId: c.id, userId: v1.id } })).toBe(1);

    await http().post(`/api/v1/photo-contests/${c.id}/vote`).set(v2.h).send({ entryId: ea.id }).expect(201);
    await http().post(`/api/v1/photo-contests/${c.id}/vote`).set(v3.h).send({ entryId: eb.id }).expect(201);
    expect(((await http().get('/api/v1/me/photo-contest-votes').set(v2.h).expect(200)).body as unknown[]).length).toBe(1);

    // Staff see live counts; the public sees nothing until the ranking is published.
    const live = (await http().get(`/api/v1/admin/photo-contests/${c.id}/results`).set(editor).expect(200)).body as { totalVotes: number; ranking: { id: string; votes: number }[] };
    expect(live.totalVotes).toBe(3);
    await http().post(`/api/v1/admin/photo-contests/${c.id}/publish-results`).set(editor).expect(409); // voting still open

    // The result must not move after the vote: no more reviews once voting closed.
    await moveTo(c.id, 'COUNTING');
    await http().post(`/api/v1/photo-contests/${c.id}/vote`).set(await citizen().then((x) => x.h)).send({ entryId: ea.id }).expect(409);
    await http().post(`/api/v1/admin/photo-contests/entries/${pending.id}/reject`).set(editor).send({ reason: 'Geç kaldı' }).expect(409);
    await http().get(`/api/v1/photo-contests/${c.id}/results`).expect(409);
    await http().post(`/api/v1/admin/photo-contests/${c.id}/publish-results`).set(editor).expect(200);

    const results = (await http().get(`/api/v1/photo-contests/${c.id}/results`).expect(200)).body as { totalVotes: number; ranking: { id: string; rank: number; votes: number }[] };
    expect(results.totalVotes).toBe(3);
    // Which of v1's parallel votes won is up to the race; that entry has 2 votes, the other 1.
    const v1Pick = (await db.prisma.photoContestVote.findFirstOrThrow({ where: { contestId: c.id, userId: v1.id } })).entryId;
    const other = v1Pick === ea.id ? eb.id : ea.id;
    expect(results.ranking.map((r) => [r.id, r.rank, r.votes])).toEqual([
      [v1Pick, 1, 2],
      [other, 2, 1],
    ]);
    expect(((await http().get(`/api/v1/photo-contests/${c.id}`).expect(200)).body as Contest).phase).toBe('RESULTS');
  });

  it('pulling an approved photo deletes its votes so those voters can vote again', async () => {
    const c = await published();
    const [a, b, v] = [await citizen(), await citizen(), await citizen()];
    const ea = (await submit(a.h, c.id).expect(201)).body as Entry;
    const eb = (await submit(b.h, c.id).expect(201)).body as Entry;
    await approve(ea.id).expect(200);
    await approve(eb.id).expect(200);
    await moveTo(c.id, 'VOTING');
    await http().post(`/api/v1/photo-contests/${c.id}/vote`).set(v.h).send({ entryId: ea.id }).expect(201);
    await http().post(`/api/v1/admin/photo-contests/entries/${ea.id}/reject`).set(editor).send({ reason: 'Başkasına ait çıktı' }).expect(200);
    expect(await db.prisma.photoContestVote.count({ where: { entryId: ea.id } })).toBe(0);
    await http().post(`/api/v1/photo-contests/${c.id}/vote`).set(v.h).send({ entryId: eb.id }).expect(201);
  });

  it('ties share a rank in the staff results', async () => {
    const c = await published();
    const [a, b, v1, v2] = [await citizen(), await citizen(), await citizen(), await citizen()];
    const ea = (await submit(a.h, c.id).expect(201)).body as Entry;
    const eb = (await submit(b.h, c.id).expect(201)).body as Entry;
    await approve(ea.id);
    await approve(eb.id);
    await moveTo(c.id, 'VOTING');
    await http().post(`/api/v1/photo-contests/${c.id}/vote`).set(v1.h).send({ entryId: ea.id }).expect(201);
    await http().post(`/api/v1/photo-contests/${c.id}/vote`).set(v2.h).send({ entryId: eb.id }).expect(201);
    const live = (await http().get(`/api/v1/admin/photo-contests/${c.id}/results`).set(editor).expect(200)).body as { ranking: { rank: number }[] };
    expect(live.ranking.map((r) => r.rank)).toEqual([1, 1]);
  });

  it('KVKK: export lists entries and votes; deleting the account withdraws entries (and their votes); anonymization clears text', async () => {
    const c = await published();
    const [a, b] = [await citizen(), await citizen()];
    const ea = (await submit(a.h, c.id).expect(201)).body as Entry;
    const eb = (await submit(b.h, c.id).expect(201)).body as Entry;
    await approve(ea.id);
    await approve(eb.id);
    await moveTo(c.id, 'VOTING');
    await http().post(`/api/v1/photo-contests/${c.id}/vote`).set(a.h).send({ entryId: eb.id }).expect(201);
    await http().post(`/api/v1/photo-contests/${c.id}/vote`).set(b.h).send({ entryId: ea.id }).expect(201);

    const exported = (await http().get('/api/v1/me/export').set(a.h).expect(200)).body as {
      photoContestEntries: { id: string }[];
      photoContestVotes: { entryId: string }[];
    };
    expect(exported.photoContestEntries.map((e) => e.id)).toEqual([ea.id]);
    expect(exported.photoContestVotes.map((v) => v.entryId)).toEqual([eb.id]);

    await http().delete('/api/v1/me').set(a.h).expect(204);
    expect((await db.prisma.photoContestEntry.findUniqueOrThrow({ where: { id: ea.id } })).status).toBe('WITHDRAWN');
    expect(await db.prisma.photoContestVote.count({ where: { entryId: ea.id } })).toBe(0); // b may vote again
    expect(await db.prisma.photoContestVote.count({ where: { entryId: eb.id } })).toBe(1); // a's own vote still counts

    expect((await t.app.get(PhotoContestService).sweep()).photosPurged).toBeGreaterThanOrEqual(1);
    expect([...storage.objects.keys()].filter((k) => k.startsWith(`contest/${ea.id}/`))).toEqual([]);

    await db.prisma.user.update({ where: { id: a.id }, data: { deletedAt: new Date(Date.now() - 31 * DAY) } });
    await t.app.get(RetentionService).run();
    expect(await db.prisma.photoContestEntry.findUniqueOrThrow({ where: { id: ea.id } })).toMatchObject({ userId: null, title: '[silindi]', photographerName: '[silindi]', caption: null });
    expect((await db.prisma.photoContestVote.findFirstOrThrow({ where: { entryId: eb.id } })).userId).toBeNull();
  });

  describe('taking an entry over into the landscape gallery (K-127)', () => {
    const promote = (entryId: string, payload: Record<string, unknown> = {}, h: Record<string, string> = editor) =>
      http().post(`/api/v1/admin/photo-contests/entries/${entryId}/promote-to-gallery`).set(h).send(payload);
    const clean = (entryId: string) => db.prisma.communityMedia.updateMany({ where: { contestEntryId: entryId }, data: { scanStatus: 'CLEAN' } });

    it('only after results, only with the separate gallery permission, once per entry; copies the file and credits the author', async () => {
      const c = await published();
      const [a, b, v] = [await citizen(), await citizen(), await citizen()];
      const ea = (await submit(a.h, c.id, { galleryConsent: 'true', photographerName: '[ÖRNEK] Objektif Ayşe' }).expect(201)).body as Entry & { galleryConsent: boolean };
      const eb = (await submit(b.h, c.id).expect(201)).body as Entry & { galleryConsent: boolean };
      expect(ea.galleryConsent).toBe(true);
      expect(eb.galleryConsent).toBe(false);
      await approve(ea.id).expect(200);
      await approve(eb.id).expect(200);
      await clean(ea.id);
      await clean(eb.id);
      await moveTo(c.id, 'VOTING');
      await http().post(`/api/v1/photo-contests/${c.id}/vote`).set(v.h).send({ entryId: ea.id }).expect(201);

      // Not before the ranking is public.
      expect((await promote(ea.id).expect(409)).body).toMatchObject({ code: 'CONTEST_PHASE' });
      await moveTo(c.id, 'COUNTING');
      await promote(ea.id).expect(409);
      await moveTo(c.id, 'RESULTS');

      // Roles, validation, consent.
      await http().post(`/api/v1/admin/photo-contests/entries/${ea.id}/promote-to-gallery`).send({}).expect(401);
      await promote(ea.id, {}, officer).expect(403);
      await promote(ea.id, { lat: 40.2 }).expect(400); // both coordinates or neither
      expect((await promote(eb.id).expect(409)).body).toMatchObject({ code: 'CONTEST_GALLERY_CONSENT_MISSING' });

      cache.areas.length = 0;
      const done = (await promote(ea.id, { sortOrder: 5 }).expect(201)).body as { galleryPhotoId: string; rank: number; votes: number; license: string; licenseNote: string; photographer: string };
      expect(done).toMatchObject({ rank: 1, votes: 1, license: 'CONTEST_CONSENT', photographer: '[ÖRNEK] Objektif Ayşe' });
      expect(done.licenseNote).toMatch(/Hemşehri Objektifi/);
      expect(cache.areas).toContain('gallery');

      const row = await db.prisma.galleryPhoto.findUniqueOrThrow({ where: { id: done.galleryPhotoId } });
      expect(row).toMatchObject({ contestEntryId: ea.id, active: true, sortOrder: 5, title: '[ÖRNEK] Göletin sabahı' });
      expect(row.fileKey.startsWith('gallery/')).toBe(true);
      expect(storage.objects.has(row.fileKey)).toBe(true);
      const audit = await db.prisma.auditLog.findFirstOrThrow({ where: { action: 'PHOTO_CONTEST_ENTRY_TO_GALLERY', entityId: row.id } });
      expect(audit.diff).toMatchObject({ entryId: ea.id, rank: 1 });

      const gallery = (await http().get('/api/v1/gallery').expect(200)).body as { id: string; photographer: string; license: string }[];
      expect(gallery.find((g) => g.id === row.id)).toMatchObject({ photographer: '[ÖRNEK] Objektif Ayşe', license: 'CONTEST_CONSENT' });

      expect((await promote(ea.id).expect(409)).body).toMatchObject({ code: 'CONTEST_ALREADY_IN_GALLERY' });
      const parallel = await Promise.all([1, 2, 3].map(() => promote(ea.id)));
      expect(parallel.map((r) => r.status)).toEqual([409, 409, 409]);
      expect(await db.prisma.galleryPhoto.count({ where: { contestEntryId: ea.id } })).toBe(1);

      const listed = (await http().get(`/api/v1/admin/photo-contests/${c.id}/entries`).set(editor).expect(200)).body as { items: { id: string; galleryPhotoId: string | null }[] };
      expect(listed.items.find((i) => i.id === ea.id)?.galleryPhotoId).toBe(row.id);
      expect(listed.items.find((i) => i.id === eb.id)?.galleryPhotoId).toBeNull();
    });

    it('refuses photos still waiting for or failing the virus scan, unknown and unapproved entries', async () => {
      const c = await published();
      const [a, b] = [await citizen(), await citizen()];
      const ea = (await submit(a.h, c.id, { galleryConsent: 'true' }).expect(201)).body as Entry;
      const pending = (await submit(b.h, c.id, { galleryConsent: 'true' }).expect(201)).body as Entry;
      await approve(ea.id).expect(200);
      await moveTo(c.id, 'RESULTS');

      expect((await promote(ea.id).expect(409)).body).toMatchObject({ code: 'MEDIA_SCAN_PENDING' });
      await db.prisma.communityMedia.updateMany({ where: { contestEntryId: ea.id }, data: { scanStatus: 'INFECTED' } });
      expect((await promote(ea.id).expect(409)).body).toMatchObject({ code: 'MEDIA_REJECTED' });
      await db.prisma.communityMedia.updateMany({ where: { contestEntryId: ea.id }, data: { scanStatus: 'UNSCANNED' } });
      await promote(ea.id, { active: false, title: '[ÖRNEK] Galeri adı', locationName: null }).expect(201); // no scanner configured = same as staff uploads
      expect(await db.prisma.galleryPhoto.findFirstOrThrow({ where: { contestEntryId: ea.id } })).toMatchObject({ active: false, title: '[ÖRNEK] Galeri adı', locationName: null });

      expect((await promote(pending.id).expect(409)).body).toMatchObject({ code: 'CONTEST_ENTRY_NOT_APPROVED' });
      await promote('00000000-0000-4000-8000-000000000000').expect(404);
      await promote('not-a-uuid').expect(400);
    });

    it('storage failure leaves no gallery row behind', async () => {
      const c = await published();
      const a = await citizen();
      const ea = (await submit(a.h, c.id, { galleryConsent: 'true' }).expect(201)).body as Entry;
      await approve(ea.id).expect(200);
      await clean(ea.id);
      await moveTo(c.id, 'RESULTS');
      storage.failPuts = true;
      try {
        await promote(ea.id).expect(500);
      } finally {
        storage.failPuts = false;
      }
      expect(await db.prisma.galleryPhoto.count({ where: { contestEntryId: ea.id } })).toBe(0);
      await promote(ea.id).expect(201);
    });

    it('KVKK: deleting the account hides the gallery copy at once; the sweep deletes it and its file; export shows the permission', async () => {
      const c = await published();
      const a = await citizen();
      const ea = (await submit(a.h, c.id, { galleryConsent: 'true' }).expect(201)).body as Entry;
      await approve(ea.id).expect(200);
      await clean(ea.id);
      await moveTo(c.id, 'RESULTS');
      const { galleryPhotoId } = (await promote(ea.id).expect(201)).body as { galleryPhotoId: string };
      const { fileKey } = await db.prisma.galleryPhoto.findUniqueOrThrow({ where: { id: galleryPhotoId } });

      const exported = (await http().get('/api/v1/me/export').set(a.h).expect(200)).body as { photoContestEntries: { id: string; galleryConsentAt: string | null }[] };
      expect(exported.photoContestEntries.find((e) => e.id === ea.id)?.galleryConsentAt).toBeTruthy();

      await http().delete('/api/v1/me').set(a.h).expect(204);
      expect((await db.prisma.galleryPhoto.findUniqueOrThrow({ where: { id: galleryPhotoId } })).active).toBe(false);
      expect(((await http().get('/api/v1/gallery').expect(200)).body as { id: string }[]).map((g) => g.id)).not.toContain(galleryPhotoId);

      cache.areas.length = 0;
      const swept = await t.app.get(PhotoContestService).sweep();
      expect(swept.galleryPhotosRemoved).toBeGreaterThanOrEqual(1);
      expect(await db.prisma.galleryPhoto.findUnique({ where: { id: galleryPhotoId } })).toBeNull();
      expect(storage.objects.has(fileKey)).toBe(false);
      expect(cache.areas).toContain('gallery');
      expect(await db.prisma.auditLog.count({ where: { action: 'GALLERY_PHOTO_DELETED', entityId: galleryPhotoId } })).toBe(1);
    });
  });
});
